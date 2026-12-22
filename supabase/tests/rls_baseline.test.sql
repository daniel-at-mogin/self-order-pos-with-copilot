begin;

create extension if not exists pgtap with schema extensions;

select plan(27);

-- Helper functions exist and are hardened
select has_function('private', 'current_staff_role', 'private.current_staff_role() exists');
select has_function('private', 'is_active_staff', 'private.is_active_staff() exists');
select has_function('private', 'is_active_admin', 'private.is_active_admin() exists');

select is_empty(
  $$select p.oid::regprocedure::text
    from pg_proc p
    where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
      and p.prosecdef
      and not coalesce(p.proconfig @> array['search_path=""'], false)$$,
  'every SECURITY DEFINER function in public/private pins an empty search_path'
);

select ok(
  not has_schema_privilege('anon', 'private', 'usage'),
  'anon cannot use the private schema'
);
select ok(
  not has_function_privilege('anon', 'private.is_active_admin()', 'execute'),
  'anon cannot execute private.is_active_admin()'
);
select ok(
  not has_function_privilege('anon', 'private.is_active_staff()', 'execute'),
  'anon cannot execute private.is_active_staff()'
);
select ok(
  not has_function_privilege('anon', 'private.current_staff_role()', 'execute'),
  'anon cannot execute private.current_staff_role()'
);
select ok(
  has_function_privilege('authenticated', 'private.is_active_admin()', 'execute'),
  'authenticated can execute private.is_active_admin() for policies'
);

-- RLS coverage: every table in public has RLS enabled
select is_empty(
  $$select c.relname
    from pg_class c
    where c.relnamespace = 'public'::regnamespace
      and c.relkind in ('r', 'p')
      and not c.relrowsecurity$$,
  'every public table has row level security enabled'
);

-- Deny-by-default privileges for objects created by later migrations
create table public.rls_baseline_probe (id int primary key);
create function public.rls_baseline_probe_fn() returns int language sql as 'select 1';

select ok(
  not has_table_privilege('anon', 'public.rls_baseline_probe', 'select,insert,update,delete'),
  'new public tables grant nothing to anon by default'
);
select ok(
  not has_table_privilege('authenticated', 'public.rls_baseline_probe', 'select,insert,update,delete'),
  'new public tables grant nothing to authenticated by default'
);
select ok(
  not has_function_privilege('anon', 'public.rls_baseline_probe_fn()', 'execute'),
  'new public functions are not executable by anon by default'
);
select ok(
  not has_function_privilege('authenticated', 'public.rls_baseline_probe_fn()', 'execute'),
  'new public functions are not executable by authenticated by default'
);

drop function public.rls_baseline_probe_fn();
drop table public.rls_baseline_probe;

-- Fixtures
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000a001', 'admin@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000a002', 'staff@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000a003', 'inactive-admin@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000a004', 'noprofile@example.com', 'authenticated', 'authenticated');

insert into public.staff_profiles (auth_user_id, name, email, role, is_active) values
  ('00000000-0000-0000-0000-00000000a001', 'Admin', 'admin@example.com', 'ADMIN', true),
  ('00000000-0000-0000-0000-00000000a002', 'Staff', 'staff@example.com', 'STAFF', true),
  ('00000000-0000-0000-0000-00000000a003', 'Admin Nonaktif', 'inactive-admin@example.com', 'ADMIN', false);

-- Active Admin
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a001","role":"authenticated"}', true);
set local role authenticated;
select is(private.current_staff_role()::text, 'ADMIN', 'active admin: role is ADMIN');
select is(private.is_active_staff(), true, 'active admin: is active staff');
select is(private.is_active_admin(), true, 'active admin: is active admin');
reset role;

-- Active Staff
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a002","role":"authenticated"}', true);
set local role authenticated;
select is(private.current_staff_role()::text, 'STAFF', 'active staff: role is STAFF');
select is(private.is_active_staff(), true, 'active staff: is active staff');
select is(private.is_active_admin(), false, 'active staff: is not admin');
reset role;

-- Deactivated Admin loses access even with a valid session
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a003","role":"authenticated"}', true);
set local role authenticated;
select is(private.current_staff_role(), null, 'inactive admin: no role');
select is(private.is_active_staff(), false, 'inactive admin: not active staff');
select is(private.is_active_admin(), false, 'inactive admin: not admin');
reset role;

-- Signed in without a profile; a forged role claim is ignored
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a004","role":"authenticated","app_role":"ADMIN"}', true);
set local role authenticated;
select is(private.is_active_staff(), false, 'no profile: not active staff');
select is(private.is_active_admin(), false, 'no profile: JWT claims do not grant admin');
reset role;

-- Anonymous callers cannot reach the helpers
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select throws_ok(
  'select private.is_active_admin()',
  '42501', null, 'anon calling a helper is denied'
);
reset role;

select is(
  (select count(*)::int from public.staff_profiles where email in ('admin@example.com', 'staff@example.com')),
  2,
  'helpers did not modify staff_profiles'
);

select * from finish();
rollback;
