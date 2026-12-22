-- RLS baseline: authorization helpers for policies and deny-by-default privileges.
--
-- Policies on later tables call these helpers instead of trusting JWT claims,
-- so a deactivated profile loses database access immediately.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- Role of the caller's ACTIVE staff profile; null when signed out, without a
-- profile, or deactivated. Security definer so policies can read
-- staff_profiles without granting broader table access.
create function private.current_staff_role()
returns public.staff_role
language sql
stable
security definer
set search_path = ''
as $$
  select sp.role
  from public.staff_profiles sp
  where sp.auth_user_id = (select auth.uid())
    and sp.is_active
$$;

create function private.is_active_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.current_staff_role() is not null
$$;

create function private.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_staff_role() = 'ADMIN', false)
$$;

revoke all on function private.current_staff_role() from public, anon, authenticated;
revoke all on function private.is_active_staff() from public, anon, authenticated;
revoke all on function private.is_active_admin() from public, anon, authenticated;
grant execute on function private.current_staff_role() to authenticated;
grant execute on function private.is_active_staff() to authenticated;
grant execute on function private.is_active_admin() to authenticated;

-- Deny by default: objects created by later migrations get no automatic
-- client access. Each migration must grant exactly what it needs and enable
-- RLS with explicit policies.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated;
alter default privileges for role postgres
  revoke execute on functions from public;
