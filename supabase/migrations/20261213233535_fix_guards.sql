-- Repair permission deletes and auth-user deletion against an existing hub.
-- Safe to run more than once. Apply this file to the live database.
-- Fresh installs already get the same functions from hub_security.sql.

create or replace function public.hub_permissions_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- DELETE must return OLD. Returning NEW yields NULL and Postgres skips the row.
  if tg_op = 'DELETE' then
    if current_user in ('postgres', 'supabase_admin', 'service_role', 'supabase_auth_admin')
       or coalesce(auth.role(), '') = 'service_role' then
      return old;
    end if;
    raise exception 'app permissions are changed by the service role';
  end if;

  if current_user in ('postgres', 'supabase_admin', 'service_role')
     or coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;
  raise exception 'app permissions are changed by the service role';
end;
$$;

create or replace function public.hub_audit_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'audit logs are immutable';
  end if;

  if tg_op = 'UPDATE' then
    -- Profile removal nulls user_id through ON DELETE SET NULL. Email stays
    -- on the row, and no other column may change. A direct edit is refused.
    if pg_trigger_depth() > 1
       and old.user_id is not null
       and new.user_id is null
       and (to_jsonb(new) - 'user_id') = (to_jsonb(old) - 'user_id')
       and not exists (
         select 1
         from public.hub_profiles
         where id = old.user_id
       )
    then
      return new;
    end if;
    raise exception 'audit logs are immutable';
  end if;

  if current_user in ('postgres', 'supabase_admin', 'service_role')
     or coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;
  raise exception 'audit logs cannot be forged';
end;
$$;

alter table public.security_audit_logs
  add column if not exists email text;

alter table public.security_audit_logs
  alter column user_id drop not null;

-- Keep the ledger when an auth user is deleted. The email column is the snapshot.
do $$
declare
  fk record;
  kept boolean := false;
begin
  for fk in
    select c.conname, pg_get_constraintdef(c.oid) as def
    from pg_constraint c
    where c.conrelid = 'public.security_audit_logs'::regclass
      and c.contype = 'f'
      and exists (
        select 1
        from unnest(c.conkey) as col(attnum)
        join pg_attribute a on a.attrelid = c.conrelid and a.attnum = col.attnum
        where a.attname = 'user_id'
      )
  loop
    if fk.def ilike '%ON DELETE SET NULL%' then
      kept := true;
    else
      execute format('alter table public.security_audit_logs drop constraint %I', fk.conname);
    end if;
  end loop;

  if not kept then
    alter table public.security_audit_logs
      add constraint security_audit_logs_user_id_fkey
      foreign key (user_id) references public.hub_profiles (id) on delete set null;
  end if;
end;
$$;
