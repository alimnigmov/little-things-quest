-- Run in a new Supabase project. Questions are seeded by 002_questions.sql.
-- All result tables are outside the exposed public schema and have RLS enabled.
begin;
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists quiz_private;
revoke all on schema quiz_private from public, anon, authenticated;

create table if not exists quiz_private.owners (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists quiz_private.settings (
  id boolean primary key default true check (id),
  enabled boolean not null default true,
  tests_enabled boolean not null default true,
  questions jsonb not null default '[]'::jsonb,
  quota_window timestamptz not null default now(),
  quota_count integer not null default 0
);
insert into quiz_private.settings(id) values(true) on conflict do nothing;
create table if not exists quiz_private.invites (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  token text not null,
  created_at timestamptz not null default now(),
  revoked boolean not null default false
);
create table if not exists quiz_private.submissions (
  run_id uuid primary key,
  mode text not null check (mode in ('real','test')),
  invite_id uuid unique references quiz_private.invites(id),
  completed_at timestamptz not null default now(),
  questions jsonb not null,
  check ((mode='real' and invite_id is not null) or (mode='test' and invite_id is null))
);
alter table quiz_private.owners enable row level security;
alter table quiz_private.settings enable row level security;
alter table quiz_private.invites enable row level security;
alter table quiz_private.submissions enable row level security;
revoke all on all tables in schema quiz_private from public, anon, authenticated;

create or replace function quiz_private.require_owner() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists(select 1 from quiz_private.owners where user_id=auth.uid()) then
    raise exception 'Доступ разрешён только владельцу.' using errcode='42501';
  end if;
end;
$$;
revoke all on function quiz_private.require_owner() from public, anon, authenticated;

create or replace function public.quiz_session(p_mode text, p_invite text, p_run_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  cfg quiz_private.settings%rowtype;
  invitation quiz_private.invites%rowtype;
  submitted quiz_private.submissions%rowtype;
begin
  select * into cfg from quiz_private.settings where id=true;
  if not cfg.enabled or (p_mode='test' and not cfg.tests_enabled) then
    return jsonb_build_object('status','paused','mode',p_mode);
  end if;
  if p_mode not in ('real','test') or p_mode is null or p_run_id is null then
    return jsonb_build_object('status','invalid','mode',p_mode);
  end if;
  if p_mode='real' then
    if p_invite is null or p_invite !~ '^[A-Za-z0-9_-]{43}$' then
      return jsonb_build_object('status','invalid','mode',p_mode);
    end if;
    select * into invitation from quiz_private.invites
      where token_hash=encode(extensions.digest(p_invite,'sha256'),'hex') and not revoked;
    if not found then return jsonb_build_object('status','invalid','mode',p_mode); end if;
    select * into submitted from quiz_private.submissions where invite_id=invitation.id;
  else
    select * into submitted from quiz_private.submissions where run_id=p_run_id and mode='test';
  end if;
  if found then
    return jsonb_build_object('status',case when submitted.run_id=p_run_id then 'completed' else 'used' end,'mode',p_mode);
  end if;
  if jsonb_array_length(cfg.questions)<>12 then raise exception 'Вопросы ещё не настроены.'; end if;
  return jsonb_build_object('status','active','mode',p_mode,'questions',cfg.questions);
end;
$$;

create or replace function public.quiz_submit(p_mode text, p_invite text, p_run_id uuid, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  cfg quiz_private.settings%rowtype;
  invitation quiz_private.invites%rowtype;
  previous quiz_private.submissions%rowtype;
  q jsonb; a jsonb; choice jsonb; selected jsonb; other_text text;
  normalized jsonb := '[]'::jsonb;
  answer_count integer;
begin
  if p_mode is null or p_mode not in ('real','test') or p_run_id is null then
    raise exception 'Некорректное прохождение.' using errcode='22023';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) is distinct from 'object' or octet_length(p_answers::text)>32768 then
    raise exception 'Некорректный формат ответов.' using errcode='22023';
  end if;
  -- Same run serializes first, then the invitation row. The UNIQUE constraint is
  -- an additional guard against simultaneous submissions of one invitation.
  perform pg_advisory_xact_lock(hashtextextended(p_run_id::text,0));
  select * into cfg from quiz_private.settings where id=true;
  if not cfg.enabled or (p_mode='test' and not cfg.tests_enabled) then
    return jsonb_build_object('error','Создатель временно отключил приём ответов.','code','paused');
  end if;
  if p_mode='real' then
    if p_invite is null or p_invite !~ '^[A-Za-z0-9_-]{43}$' then
      return jsonb_build_object('error','Недействительное приглашение.','code','invalid');
    end if;
    select * into invitation from quiz_private.invites
      where token_hash=encode(extensions.digest(p_invite,'sha256'),'hex') and not revoked for update;
    if not found then return jsonb_build_object('error','Недействительное приглашение.','code','invalid'); end if;
    select * into previous from quiz_private.submissions where invite_id=invitation.id;
    if found and previous.run_id<>p_run_id then
      return jsonb_build_object('error','Эта одноразовая ссылка уже использована.','code','used');
    end if;
  end if;
  select * into previous from quiz_private.submissions where run_id=p_run_id;
  if found then
    if previous.mode=p_mode and previous.invite_id is not distinct from invitation.id then
      return jsonb_build_object('ok',true,'receipt',previous.run_id,'duplicate',true);
    end if;
    return jsonb_build_object('error','Идентификатор прохождения уже использован.','code','used');
  end if;
  select count(*) into answer_count from jsonb_object_keys(p_answers);
  if answer_count<>12 or jsonb_array_length(cfg.questions)<>12 then
    raise exception 'Ответы должны соответствовать всем 12 вопросам.' using errcode='22023';
  end if;
  for q in select value from jsonb_array_elements(cfg.questions) loop
    a := p_answers->(q->>'id');
    if q->>'type' in ('text','consent') then
      if jsonb_typeof(a) is distinct from 'string' or length(a#>>'{}')>2000 then
        raise exception 'Некорректный текст ответа.' using errcode='22023';
      end if;
      if q->>'type'='consent' and a#>>'{}'<>'Да' then
        raise exception 'Нужно согласие на прохождение.' using errcode='22023';
      end if;
      a := to_jsonb(btrim(a#>>'{}'));
    else
      if jsonb_typeof(a) is distinct from 'object' then raise exception 'Неверный мультивыбор.' using errcode='22023'; end if;
      select count(*) into answer_count from jsonb_object_keys(a);
      if answer_count<>2 or jsonb_typeof(a->'selected') is distinct from 'array' or jsonb_typeof(a->'other') is distinct from 'string' then
        raise exception 'Неверный формат мультивыбора.' using errcode='22023';
      end if;
      selected := a->'selected'; other_text := a->>'other';
      if jsonb_array_length(selected)>jsonb_array_length(q->'options') or length(other_text)>500 then
        raise exception 'Слишком длинный ответ.' using errcode='22023';
      end if;
      for choice in select value from jsonb_array_elements(selected) loop
        if jsonb_typeof(choice) is distinct from 'string' or not (q->'options' ? (choice#>>'{}')) then
          raise exception 'Неизвестный вариант ответа.' using errcode='22023';
        end if;
      end loop;
      select count(distinct value) into answer_count from jsonb_array_elements(selected);
      if answer_count<>jsonb_array_length(selected) then raise exception 'Варианты не должны повторяться.' using errcode='22023'; end if;
      if q ? 'exclusive' and selected ? (q->>'exclusive') and answer_count>1 then
        raise exception 'Несовместимые варианты ответа.' using errcode='22023';
      end if;
      if other_text<>'' and not coalesce(selected ? (q->>'other'),false) then
        raise exception 'Свой вариант не выбран.' using errcode='22023';
      end if;
      if coalesce(selected ? (q->>'other'),false) and btrim(other_text)='' then
        raise exception 'Впиши свой вариант или убери его из выбранных.' using errcode='22023';
      end if;
      a := jsonb_build_object('selected',selected,'other',btrim(other_text));
    end if;
    normalized := normalized || jsonb_build_array(jsonb_build_object('id',q->>'id','question',q->>'title','answer',a));
  end loop;
  -- A bounded, server-side burst limit; no IP or browser identifiers are stored.
  select * into cfg from quiz_private.settings where id=true for update;
  if not cfg.enabled then return jsonb_build_object('error','Приём ответов отключён.','code','paused'); end if;
  if cfg.quota_window<clock_timestamp()-interval '1 minute' then
    update quiz_private.settings set quota_window=clock_timestamp(),quota_count=1 where id=true;
  elsif cfg.quota_count>=30 then
    return jsonb_build_object('error','Много отправок подряд. Попробуй через минуту.','code','rate_limited');
  else
    update quiz_private.settings set quota_count=quota_count+1 where id=true;
  end if;
  insert into quiz_private.submissions(run_id,mode,invite_id,questions)
    values(p_run_id,p_mode,invitation.id,normalized);
  return jsonb_build_object('ok',true,'receipt',p_run_id,'duplicate',false);
end;
$$;

create or replace function public.quiz_create_link() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare token text; invitation quiz_private.invites%rowtype;
begin
  perform quiz_private.require_owner();
  token := translate(rtrim(encode(extensions.gen_random_bytes(32),'base64'),'='),'+/','-_');
  insert into quiz_private.invites(token_hash,token)
    values(encode(extensions.digest(token,'sha256'),'hex'),token) returning * into invitation;
  return jsonb_build_object('id',invitation.id,'token',token,'created_at',invitation.created_at,'used',false);
end;
$$;

create or replace function public.quiz_owner_data() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare links jsonb; results jsonb; enabled boolean;
begin
  perform quiz_private.require_owner();
  select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'token',i.token,'created_at',i.created_at,
    'used',exists(select 1 from quiz_private.submissions s where s.invite_id=i.id)) order by i.created_at),'[]'::jsonb)
    into links from quiz_private.invites i;
  select coalesce(jsonb_agg(jsonb_build_object('schema_version',1,'run_id',s.run_id,'mode',s.mode,
    'link_id',s.invite_id,'completed_at',s.completed_at,'questions',s.questions) order by s.completed_at desc),'[]'::jsonb)
    into results from quiz_private.submissions s;
  select s.enabled into enabled from quiz_private.settings s where id=true;
  return jsonb_build_object('links',links,'results',results,'enabled',enabled);
end;
$$;

create or replace function public.quiz_set_enabled(p_enabled boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform quiz_private.require_owner();
  if p_enabled is null then raise exception 'Укажи состояние опроса.' using errcode='22023'; end if;
  update quiz_private.settings set enabled=p_enabled where id=true;
  return jsonb_build_object('ok',true,'enabled',p_enabled);
end;
$$;

revoke all on function public.quiz_session(text,text,uuid) from public,anon,authenticated;
revoke all on function public.quiz_submit(text,text,uuid,jsonb) from public,anon,authenticated;
revoke all on function public.quiz_create_link() from public,anon,authenticated;
revoke all on function public.quiz_owner_data() from public,anon,authenticated;
revoke all on function public.quiz_set_enabled(boolean) from public,anon,authenticated;
grant execute on function public.quiz_session(text,text,uuid) to anon,authenticated;
grant execute on function public.quiz_submit(text,text,uuid,jsonb) to anon,authenticated;
grant execute on function public.quiz_create_link() to authenticated;
grant execute on function public.quiz_owner_data() to authenticated;
grant execute on function public.quiz_set_enabled(boolean) to authenticated;
commit;
