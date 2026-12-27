-- Non-destructive revocation and internal QA archival.
begin;
alter table quiz_private.owners add column if not exists is_active boolean not null default true;
alter table quiz_private.submissions add column if not exists is_qa boolean not null default false;
alter table quiz_private.invites add column if not exists is_qa boolean not null default false;

create or replace function quiz_private.require_owner() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists(select 1 from quiz_private.owners where user_id=auth.uid() and is_active) then
    raise exception 'Доступ разрешён только владельцу.' using errcode='42501';
  end if;
end;
$$;

create or replace function public.quiz_setup_check(p_secret text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_secret is null or p_secret !~ '^[A-Za-z0-9_-]{43}$' then return false; end if;
  return exists(select 1 from quiz_private.settings where id=true
    and owner_setup_hash=encode(extensions.digest(p_secret,'sha256'),'hex'))
    and not exists(select 1 from quiz_private.owners where is_active);
end;
$$;

create or replace function public.quiz_owner_data() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare links jsonb; results jsonb; enabled boolean;
begin
  perform quiz_private.require_owner();
  select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'token',i.token,'created_at',i.created_at,
    'used',exists(select 1 from quiz_private.submissions s where s.invite_id=i.id)) order by i.created_at),'[]'::jsonb)
    into links from quiz_private.invites i where not i.is_qa;
  select coalesce(jsonb_agg(jsonb_build_object('schema_version',1,'run_id',s.run_id,'mode',s.mode,
    'link_id',s.invite_id,'completed_at',s.completed_at,'questions',s.questions) order by s.completed_at desc),'[]'::jsonb)
    into results from quiz_private.submissions s where not s.is_qa;
  select s.enabled into enabled from quiz_private.settings s where id=true;
  return jsonb_build_object('links',links,'results',results,'enabled',enabled);
end;
$$;
revoke all on function quiz_private.require_owner() from public,anon,authenticated;
revoke all on function public.quiz_setup_check(text) from public,anon,authenticated;
grant execute on function public.quiz_setup_check(text) to service_role;
revoke all on function public.quiz_owner_data() from public,anon,authenticated;
grant execute on function public.quiz_owner_data() to authenticated;
commit;
