begin;

create extension if not exists pgtap with schema extensions;

select plan(39);

select has_table('public', 'dining_tables', 'dining_tables exists');
select has_table('public', 'dining_table_numbers', 'dining_table_numbers registry exists');
select has_table('public', 'audit_logs', 'audit_logs exists');

-- Privileges: no direct writes from clients; registry and audit log are server-only
select ok(
  not has_table_privilege('anon', 'public.dining_tables', 'select,insert,update,delete'),
  'anon has no access to dining_tables'
);
select ok(
  not has_table_privilege('authenticated', 'public.dining_tables', 'insert,update,delete'),
  'authenticated cannot write dining_tables directly'
);
select ok(
  not has_table_privilege('authenticated', 'public.dining_table_numbers', 'select,insert,update,delete')
  and not has_table_privilege('anon', 'public.dining_table_numbers', 'select,insert,update,delete'),
  'clients have no access to the table number registry'
);
select ok(
  not has_table_privilege('authenticated', 'public.audit_logs', 'select,insert,update,delete')
  and not has_table_privilege('anon', 'public.audit_logs', 'select,insert,update,delete'),
  'clients have no direct access to audit_logs'
);
select ok(
  not has_function_privilege('anon', 'public.admin_create_dining_table(integer)', 'execute')
  and not has_function_privilege('anon', 'public.admin_update_dining_table(uuid, integer, boolean)', 'execute'),
  'anon cannot execute table admin RPCs'
);

-- Fixtures
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000b001', 'admin@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000b002', 'staff@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000b003', 'inactive-admin@example.com', 'authenticated', 'authenticated');

insert into public.staff_profiles (auth_user_id, name, email, role, is_active) values
  ('00000000-0000-0000-0000-00000000b001', 'Admin', 'admin@example.com', 'ADMIN', true),
  ('00000000-0000-0000-0000-00000000b002', 'Staff', 'staff@example.com', 'STAFF', true),
  ('00000000-0000-0000-0000-00000000b003', 'Admin Nonaktif', 'inactive-admin@example.com', 'ADMIN', false);

-- Non-Admin callers are rejected
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000b002","role":"authenticated"}', true);
set local role authenticated;
select throws_ok('select public.admin_create_dining_table(1)', '42501', 'FORBIDDEN', 'staff cannot create tables');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000b003","role":"authenticated"}', true);
set local role authenticated;
select throws_ok('select public.admin_create_dining_table(1)', '42501', 'FORBIDDEN', 'inactive admin cannot create tables');
reset role;

-- Active Admin creates and updates tables
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000b001","role":"authenticated"}', true);
set local role authenticated;

select is((public.admin_create_dining_table(1)).table_number, 1, 'admin creates table 1');
select isnt((select table_code from public.dining_tables where table_number = 1), null, 'table_code is generated');
select is(
  (select is_active from public.dining_tables where table_number = 1), true, 'new tables are active'
);
select throws_ok('select public.admin_create_dining_table(1)', '23505', 'TABLE_NUMBER_UNAVAILABLE', 'duplicate number is rejected');
select throws_ok('select public.admin_create_dining_table(0)', '22023', 'INVALID_TABLE_NUMBER', 'number 0 is rejected');
select throws_ok('select public.admin_create_dining_table(1000)', '22023', 'INVALID_TABLE_NUMBER', 'number 1000 is rejected');
select throws_ok('select public.admin_create_dining_table(null)', '22023', 'INVALID_TABLE_NUMBER', 'null number is rejected');
select is((public.admin_create_dining_table(999)).table_number, 999, 'number 999 is accepted');

create temp table original_code on commit drop as
  select table_code from public.dining_tables where table_number = 1;

select is(
  (public.admin_update_dining_table((select id from public.dining_tables where table_number = 1), 2, null)).table_number,
  2,
  'admin renumbers table 1 to 2'
);
select throws_ok('select public.admin_create_dining_table(1)', '23505', 'TABLE_NUMBER_UNAVAILABLE', 'retired number cannot be reused by a new table');
select throws_ok(
  'select public.admin_update_dining_table((select id from public.dining_tables where table_number = 2), 1, null)',
  '23505', 'TABLE_NUMBER_UNAVAILABLE', 'retired number cannot be reclaimed by its previous table'
);
select throws_ok(
  'select public.admin_update_dining_table((select id from public.dining_tables where table_number = 2), 999, null)',
  '23505', 'TABLE_NUMBER_UNAVAILABLE', 'renumbering onto a used number is rejected'
);
select throws_ok(
  'select public.admin_update_dining_table(''00000000-0000-0000-0000-000000000000'', 5, null)',
  'P0002', 'TABLE_NOT_FOUND', 'unknown table is reported as not found'
);
select throws_ok(
  'select public.admin_update_dining_table((select id from public.dining_tables where table_number = 2), 1000, null)',
  '22023', 'INVALID_TABLE_NUMBER', 'out-of-range renumber is rejected'
);
select is(
  (public.admin_update_dining_table((select id from public.dining_tables where table_number = 2), null, false)).is_active,
  false,
  'admin deactivates a table'
);
select is(
  (select count(*)::int from public.dining_tables where table_number = 2), 1, 'deactivated table keeps its number'
);
select is(
  (public.admin_update_dining_table((select id from public.dining_tables where table_number = 2), null, true)).is_active,
  true,
  'admin reactivates a table'
);
select lives_ok(
  'select public.admin_update_dining_table((select id from public.dining_tables where table_number = 2), 2, true)',
  'no-op update succeeds'
);
reset role;

-- Staff cannot read tables directly
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000b002","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*)::int from public.dining_tables), 0, 'staff cannot read dining tables');
select throws_ok(
  'select public.admin_update_dining_table((select id from public.dining_tables limit 1), null, false)',
  '42501', 'FORBIDDEN', 'staff cannot update tables'
);
reset role;

-- Server-side state checks
select is(
  (select table_code from public.dining_tables where table_number = 2),
  (select table_code from original_code),
  'table_code survives renumbering'
);
select is(
  (select retired_at is not null from public.dining_table_numbers where table_number = 1),
  true,
  'old number is recorded as retired'
);
select is(
  (select count(*)::int from public.audit_logs where action = 'TABLE_CREATED'),
  2,
  'each successful create writes exactly one audit row; failures write none'
);
select is(
  (select count(*)::int from public.audit_logs where action = 'TABLE_UPDATED'),
  3,
  'each effective update writes one audit row; no-op and failed updates write none'
);
select is(
  (select count(*)::int from public.audit_logs a
   join public.staff_profiles sp on sp.id = a.actor_staff_id
   where sp.email = 'admin@example.com'),
  5,
  'audit rows record the acting Admin'
);

-- Immutability guards apply even to privileged sessions
select throws_ok(
  'update public.dining_tables set table_code = gen_random_uuid() where table_number = 2',
  '55000', null, 'table_code cannot be changed'
);
select throws_ok('delete from public.dining_tables', '55000', null, 'tables cannot be hard-deleted');
select throws_ok('delete from public.dining_table_numbers', '55000', null, 'registry rows cannot be deleted');
select throws_ok('update public.audit_logs set action = ''TAMPERED''', '55000', null, 'audit logs cannot be updated');

select * from finish();
rollback;
