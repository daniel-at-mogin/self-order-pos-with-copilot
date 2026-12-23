begin;

create extension if not exists pgtap with schema extensions;

select plan(55);

select has_table('public', 'restaurant_settings', 'restaurant_settings exists');
select has_table('public', 'restaurant_public_status', 'restaurant_public_status exists');
select hasnt_column('public', 'restaurant_public_status', 'updated_by', 'public status exposes no staff identifier');
select hasnt_column('public', 'restaurant_public_status', 'temporarily_closed_at', 'public status exposes no close timestamp');

-- Privileges
select ok(
  not has_table_privilege('anon', 'public.restaurant_settings', 'select,insert,update,delete'),
  'anon has no access to restaurant_settings'
);
select ok(
  not has_table_privilege('authenticated', 'public.restaurant_settings', 'insert,update,delete'),
  'authenticated cannot write restaurant_settings directly'
);
select ok(
  has_table_privilege('anon', 'public.restaurant_public_status', 'select')
  and not has_table_privilege('anon', 'public.restaurant_public_status', 'insert,update,delete')
  and not has_table_privilege('authenticated', 'public.restaurant_public_status', 'insert,update,delete'),
  'public status is read-only for clients'
);
select ok(
  not has_function_privilege('anon', 'public.admin_update_operating_hours(time, time)', 'execute')
  and not has_function_privilege('anon', 'public.admin_temporarily_close_restaurant(public.temporary_close_reason, text)', 'execute')
  and not has_function_privilege('anon', 'public.admin_reopen_restaurant()', 'execute'),
  'anon cannot execute restaurant admin RPCs'
);
select ok(
  exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'restaurant_public_status'
  ),
  'public status is published to Realtime'
);
select ok(
  not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'restaurant_settings'
  ),
  'private settings are not published to Realtime'
);

-- Next opening (shared fixtures with src/tests/operating-hours.test.ts)
select is(private.next_opening_after('09:00', '2026-12-23T08:59:00+07:00'), '2026-12-23T09:00:00+07:00'::timestamptz, 'before opening: today');
select is(private.next_opening_after('09:00', '2026-12-23T09:00:00+07:00'), '2026-12-24T09:00:00+07:00'::timestamptz, 'at opening: tomorrow');
select is(private.next_opening_after('09:00', '2026-12-23T23:30:00+07:00'), '2026-12-24T09:00:00+07:00'::timestamptz, 'after closing: tomorrow');
select is(private.next_opening_after('17:00', '2026-12-24T01:00:00+07:00'), '2026-12-24T17:00:00+07:00'::timestamptz, 'overnight after midnight: today');
select is(private.next_opening_after('17:00', '2026-12-31T20:00:00+07:00'), '2027-01-01T17:00:00+07:00'::timestamptz, 'crosses year boundary');
select is(private.next_opening_after('00:00', '2026-12-23T23:59:59+07:00'), '2026-12-24T00:00:00+07:00'::timestamptz, 'midnight opening');

-- Defaults
select is((select opening_time from public.restaurant_settings), null, 'hours start unconfigured');
select is((select count(*)::int from public.restaurant_public_status), 1, 'public status row exists');
select throws_ok('insert into public.restaurant_settings (id) values (false)', '23514', null, 'only one settings row is allowed');
select throws_ok('delete from public.restaurant_settings', '55000', null, 'settings cannot be deleted');

-- Fixtures
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000c001', 'admin@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000c002', 'staff@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000c003', 'inactive-admin@example.com', 'authenticated', 'authenticated');

insert into public.staff_profiles (auth_user_id, name, email, role, is_active) values
  ('00000000-0000-0000-0000-00000000c001', 'Admin', 'admin@example.com', 'ADMIN', true),
  ('00000000-0000-0000-0000-00000000c002', 'Staff', 'staff@example.com', 'STAFF', true),
  ('00000000-0000-0000-0000-00000000c003', 'Admin Nonaktif', 'inactive-admin@example.com', 'ADMIN', false);

-- Staff can view but not change
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c002","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*)::int from public.restaurant_settings), 1, 'staff can read settings');
select throws_ok('select public.admin_update_operating_hours(''09:00'', ''22:00'')', '42501', 'FORBIDDEN', 'staff cannot change hours');
select throws_ok('select public.admin_temporarily_close_restaurant(''EMERGENCY'')', '42501', 'FORBIDDEN', 'staff cannot close');
select throws_ok('select public.admin_reopen_restaurant()', '42501', 'FORBIDDEN', 'staff cannot reopen');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*)::int from public.restaurant_settings), 0, 'inactive admin cannot read settings');
select throws_ok('select public.admin_update_operating_hours(''09:00'', ''22:00'')', '42501', 'FORBIDDEN', 'inactive admin cannot change hours');
reset role;

-- Active Admin
create temp table expected_until on commit drop as
  select private.next_opening_after('09:00', now()) as first_hours,
         private.next_opening_after('10:00', now()) as second_hours;
grant select on expected_until to authenticated;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}', true);
set local role authenticated;

select throws_ok('select public.admin_temporarily_close_restaurant(''EMERGENCY'')', '55000', 'OPERATING_HOURS_NOT_CONFIGURED', 'cannot close before hours are configured');
select throws_ok('select public.admin_update_operating_hours(''09:00'', ''09:00'')', '22023', 'INVALID_OPERATING_HOURS', 'equal hours are rejected');
select throws_ok('select public.admin_update_operating_hours(null, ''22:00'')', '22023', 'INVALID_OPERATING_HOURS', 'missing hours are rejected');
select throws_ok('select public.admin_update_operating_hours(''09:00:30'', ''22:00'')', '22023', 'INVALID_OPERATING_HOURS', 'seconds are rejected');

select is((public.admin_update_operating_hours('09:00', '22:00')).opening_time, '09:00'::time, 'admin sets hours');
select lives_ok('select public.admin_update_operating_hours(''09:00'', ''22:00'')', 'unchanged hours succeed');

select throws_ok('select public.admin_temporarily_close_restaurant(null)', '22023', 'INVALID_TEMPORARY_CLOSE_REASON', 'reason is required');
select throws_ok('select public.admin_temporarily_close_restaurant(''OTHER'', ''   '')', '22023', 'INVALID_TEMPORARY_CLOSE_REASON', 'OTHER requires text');
select throws_ok('select public.admin_temporarily_close_restaurant(''OTHER'', repeat(''x'', 201))', '22023', 'INVALID_TEMPORARY_CLOSE_REASON', 'OTHER text max 200');
select throws_ok('select public.admin_temporarily_close_restaurant(''OUT_OF_STOCK'', ''extra'')', '22023', 'INVALID_TEMPORARY_CLOSE_REASON', 'text only allowed for OTHER');

select is(
  (public.admin_temporarily_close_restaurant('OUT_OF_STOCK')).temporary_close_until,
  (select first_hours from expected_until),
  'close lasts until the next opening'
);
select throws_ok('select public.admin_temporarily_close_restaurant(''EMERGENCY'')', '55000', 'ALREADY_TEMPORARILY_CLOSED', 'cannot close twice');

select is(
  (public.admin_update_operating_hours('10:00', '23:00')).temporary_close_until,
  (select second_hours from expected_until),
  'changing hours re-anchors an active close'
);

select is((public.admin_reopen_restaurant()).temporary_close_reason, null, 'admin reopens');
select throws_ok('select public.admin_reopen_restaurant()', '55000', 'NOT_TEMPORARILY_CLOSED', 'cannot reopen when not closed');

select is(
  (public.admin_temporarily_close_restaurant('OTHER', '  Listrik padam  ')).temporary_close_reason_other,
  'Listrik padam',
  'OTHER text is stored trimmed'
);
reset role;

-- Public projection mirrors the close for customers
set local role anon;
select is((select temporary_close_reason from public.restaurant_public_status), 'OTHER'::public.temporary_close_reason, 'anon sees the close reason');
select is((select temporary_close_reason_other from public.restaurant_public_status), 'Listrik padam', 'anon sees the reason text');
select is((select opening_time from public.restaurant_public_status), '10:00'::time, 'anon sees the hours');
select throws_ok('select count(*) from public.restaurant_settings', '42501', null, 'anon cannot read settings');
reset role;

-- Lazy auto-reset: a close whose end has passed no longer counts
update public.restaurant_settings
set temporarily_closed_at = now() - interval '2 days', temporary_close_until = now() - interval '1 day';

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}', true);
set local role authenticated;
select throws_ok('select public.admin_reopen_restaurant()', '55000', 'NOT_TEMPORARILY_CLOSED', 'expired close cannot be reopened');
select is((public.admin_temporarily_close_restaurant('EMERGENCY')).temporary_close_reason, 'EMERGENCY'::public.temporary_close_reason, 'expired close can be replaced');
reset role;

-- Audit trail
select is((select count(*)::int from public.audit_logs where action = 'OPERATING_HOURS_UPDATED'), 2, 'effective hour changes are audited once each');
select is((select count(*)::int from public.audit_logs where action = 'RESTAURANT_TEMPORARILY_CLOSED'), 3, 'each close is audited');
select is((select count(*)::int from public.audit_logs where action = 'RESTAURANT_REOPENED'), 1, 'reopen is audited; failures are not');
select is(
  (select count(*)::int from public.audit_logs a join public.staff_profiles sp on sp.id = a.actor_staff_id
   where sp.email = 'admin@example.com' and a.entity_type = 'restaurant_settings'),
  6,
  'audit rows record the acting Admin'
);
select is(
  (select after ->> 'temporary_close_reason' from public.audit_logs where action = 'RESTAURANT_TEMPORARILY_CLOSED' order by created_at, id limit 1) is not null,
  true,
  'close audit captures the reason'
);
select is(
  (select updated_by from public.restaurant_settings),
  (select id from public.staff_profiles where email = 'admin@example.com'),
  'settings record the last Admin'
);
select throws_ok('delete from public.restaurant_public_status', '55000', null, 'public status cannot be deleted');

select * from finish();
rollback;