begin;

create extension if not exists pgtap with schema extensions;

select plan(15);

select has_function('private', 'bootstrap_first_admin', array['text', 'text'], 'private.bootstrap_first_admin(text, text) exists');
select ok(
  (select prosecdef from pg_proc where oid = 'private.bootstrap_first_admin(text, text)'::regprocedure),
  'bootstrap_first_admin is SECURITY DEFINER'
);

-- Privileges: browser roles can never bootstrap an Admin
select ok(
  not has_function_privilege('anon', 'private.bootstrap_first_admin(text, text)', 'execute'),
  'anon cannot execute bootstrap_first_admin'
);
select ok(
  not has_function_privilege('authenticated', 'private.bootstrap_first_admin(text, text)', 'execute'),
  'authenticated cannot execute bootstrap_first_admin'
);
select ok(
  has_function_privilege('service_role', 'private.bootstrap_first_admin(text, text)', 'execute'),
  'service_role can execute bootstrap_first_admin'
);

-- Start from an empty profile table (rolled back at the end)
delete from public.staff_profiles;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000f0a1', 'first.admin@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000f0b1', 'second@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000f0c1', 'already.staff@example.com', 'authenticated', 'authenticated');

-- Validation
select throws_ok(
  $$select private.bootstrap_first_admin('first.admin@example.com', '   ')$$,
  '22023', 'Name is required', 'blank name is rejected'
);
select throws_ok(
  $$select private.bootstrap_first_admin('  ', 'Pemilik')$$,
  '22023', 'Email is required', 'blank email is rejected'
);
select throws_ok(
  $$select private.bootstrap_first_admin('missing@example.com', 'Pemilik')$$,
  'P0002', null, 'unknown Auth email is rejected'
);

-- An Auth user that already has a (STAFF) profile cannot be bootstrapped
insert into public.staff_profiles (auth_user_id, name, email, role) values
  ('00000000-0000-0000-0000-00000000f0c1', 'Staff Lama', 'already.staff@example.com', 'STAFF');
select throws_ok(
  $$select private.bootstrap_first_admin('already.staff@example.com', 'Staff Lama')$$,
  '23505', null, 'an Auth user with an existing profile is rejected'
);

-- Success with normalized email and trimmed name
select lives_ok(
  $$select private.bootstrap_first_admin('  First.Admin@Example.COM ', '  Pemilik Resto  ')$$,
  'first Admin is bootstrapped'
);
select results_eq(
  $$select auth_user_id, name, email, role::text, is_active
    from public.staff_profiles where role = 'ADMIN'$$,
  $$values ('00000000-0000-0000-0000-00000000f0a1'::uuid, 'Pemilik Resto'::text, 'first.admin@example.com'::text, 'ADMIN'::text, true)$$,
  'Admin profile is linked, normalized, and active'
);

-- One-time: any existing Admin (active or inactive) disables the bootstrap
select throws_ok(
  $$select private.bootstrap_first_admin('second@example.com', 'Kedua')$$,
  '55000', null, 'second bootstrap is rejected while an Admin exists'
);
update public.staff_profiles set is_active = false where role = 'ADMIN';
select throws_ok(
  $$select private.bootstrap_first_admin('second@example.com', 'Kedua')$$,
  '55000', null, 'bootstrap stays disabled when the only Admin is inactive'
);
select is(
  (select count(*)::int from public.staff_profiles where role = 'ADMIN'),
  1,
  'exactly one Admin profile exists'
);

-- Browser roles cannot call it even when no Admin exists
delete from public.staff_profiles where role = 'ADMIN';
set local role authenticated;
select throws_ok(
  $$select private.bootstrap_first_admin('second@example.com', 'Kedua')$$,
  '42501', null, 'authenticated call is denied with permission error'
);
reset role;

select * from finish();
rollback;