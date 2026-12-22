begin;

create extension if not exists pgtap with schema extensions;

select plan(20);

-- Schema
select has_table('public', 'staff_profiles', 'staff_profiles table exists');
select enum_has_labels('public', 'staff_role', array['ADMIN', 'STAFF'], 'staff_role has exactly ADMIN and STAFF');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.staff_profiles'::regclass),
  'RLS is enabled on staff_profiles'
);

-- Fixtures (as the migration owner)
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b1', 'staff@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c1', 'noprofile@example.com', 'authenticated', 'authenticated');

insert into public.staff_profiles (auth_user_id, name, email, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'Admin Satu', 'admin@example.com', 'ADMIN');
insert into public.staff_profiles (auth_user_id, name, email, role, updated_at) values
  ('00000000-0000-0000-0000-0000000000b1', 'Staff Satu', 'staff@example.com', 'STAFF', '2000-01-01T00:00:00Z');

select ok(
  (select is_active from public.staff_profiles where email = 'admin@example.com'),
  'is_active defaults to true'
);

-- Constraints
select throws_ok(
  $$insert into public.staff_profiles (auth_user_id, name, email, role)
    values ('00000000-0000-0000-0000-0000000000c1', '   ', 'noprofile@example.com', 'STAFF')$$,
  '23514', null, 'blank name is rejected'
);
select throws_ok(
  $$insert into public.staff_profiles (auth_user_id, name, email, role)
    values ('00000000-0000-0000-0000-0000000000c1', 'Nama', 'NoProfile@Example.com', 'STAFF')$$,
  '23514', null, 'non-normalized email is rejected'
);
select throws_ok(
  $$insert into public.staff_profiles (auth_user_id, name, email, role)
    values ('00000000-0000-0000-0000-0000000000c1', 'Nama', 'noprofile@example.com', 'OWNER')$$,
  '22P02', null, 'roles other than ADMIN/STAFF are rejected'
);
select throws_ok(
  $$insert into public.staff_profiles (auth_user_id, name, email, role)
    values ('00000000-0000-0000-0000-0000000000a1', 'Lagi', 'other@example.com', 'STAFF')$$,
  '23505', null, 'one profile per auth user'
);
select throws_ok(
  $$insert into public.staff_profiles (auth_user_id, name, email, role)
    values ('00000000-0000-0000-0000-0000000000c1', 'Nama', 'admin@example.com', 'STAFF')$$,
  '23505', null, 'profile email is unique'
);
select throws_ok(
  $$delete from auth.users where id = '00000000-0000-0000-0000-0000000000b1'$$,
  '23503', null, 'auth user with a profile cannot be deleted'
);

update public.staff_profiles set name = 'Staff Dua' where email = 'staff@example.com';
select ok(
  (select updated_at > '2000-01-01T00:00:00Z' from public.staff_profiles where email = 'staff@example.com'),
  'updated_at is refreshed on update'
);

-- Anonymous access
set local role anon;
select throws_ok(
  'select * from public.staff_profiles',
  '42501', null, 'anon cannot read staff_profiles'
);
reset role;

-- Authenticated Staff: own row only, no writes
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}',
  true
);
set local role authenticated;

select results_eq(
  'select email from public.staff_profiles',
  $$values ('staff@example.com'::text)$$,
  'authenticated user sees only their own profile'
);
select throws_ok(
  $$insert into public.staff_profiles (auth_user_id, name, email, role)
    values ('00000000-0000-0000-0000-0000000000c1', 'Nama', 'noprofile@example.com', 'ADMIN')$$,
  '42501', null, 'authenticated cannot insert profiles'
);
select throws_ok(
  $$update public.staff_profiles set role = 'ADMIN'$$,
  '42501', null, 'authenticated cannot change their own role'
);
select throws_ok(
  $$update public.staff_profiles set is_active = true$$,
  '42501', null, 'authenticated cannot change their own active status'
);
select throws_ok(
  $$delete from public.staff_profiles$$,
  '42501', null, 'authenticated cannot delete profiles'
);
reset role;

-- Authenticated Admin also sees only their own row through the client role
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}',
  true
);
set local role authenticated;
select results_eq(
  'select role::text from public.staff_profiles',
  $$values ('ADMIN'::text)$$,
  'admin session reads only its own profile'
);
reset role;

-- Authenticated user without a profile
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}',
  true
);
set local role authenticated;
select is_empty(
  'select 1 from public.staff_profiles',
  'user without a profile sees no rows'
);
reset role;

select ok(
  (select role = 'STAFF' and is_active from public.staff_profiles where email = 'staff@example.com'),
  'blocked writes left the staff profile unchanged'
);

select * from finish();
rollback;
