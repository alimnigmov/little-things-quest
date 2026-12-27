begin;
alter table quiz_private.settings add column if not exists owner_setup_hash text;

create or replace function public.quiz_setup_check(p_secret text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_secret is null or p_secret !~ '^[A-Za-z0-9_-]{43}$' then return false; end if;
  return exists(select 1 from quiz_private.settings where id=true
    and owner_setup_hash=encode(extensions.digest(p_secret,'sha256'),'hex'))
    and not exists(select 1 from quiz_private.owners);
end;
$$;

create or replace function public.quiz_setup_finish(p_secret text,p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare cfg quiz_private.settings%rowtype;
begin
  select * into cfg from quiz_private.settings where id=true for update;
  if not public.quiz_setup_check(p_secret) or p_user_id is null then
    raise exception 'Первоначальная настройка недоступна.' using errcode='42501';
  end if;
  insert into quiz_private.owners(user_id) values(p_user_id);
  update quiz_private.settings set owner_setup_hash=null where id=true;
end;
$$;
revoke all on function public.quiz_setup_check(text) from public,anon,authenticated;
revoke all on function public.quiz_setup_finish(text,uuid) from public,anon,authenticated;
grant execute on function public.quiz_setup_check(text) to service_role;
grant execute on function public.quiz_setup_finish(text,uuid) to service_role;
commit;
