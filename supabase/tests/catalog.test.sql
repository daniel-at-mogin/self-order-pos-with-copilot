begin;

create extension if not exists pgtap with schema extensions;

select plan(72);

select has_table('public', 'categories', 'categories exists');
select has_table('public', 'menus', 'menus exists');

-- Privileges: clients cannot write catalog tables directly; anon has no access yet
select ok(
  not has_table_privilege('anon', 'public.categories', 'select,insert,update,delete')
  and not has_table_privilege('anon', 'public.menus', 'select,insert,update,delete'),
  'anon has no access to categories or menus'
);
select ok(
  not has_table_privilege('authenticated', 'public.categories', 'insert,update,delete')
  and not has_table_privilege('authenticated', 'public.menus', 'insert,update,delete'),
  'authenticated cannot write categories or menus directly'
);
select ok(
  not has_function_privilege('anon', 'public.admin_create_category(text)', 'execute')
  and not has_function_privilege('anon', 'public.admin_update_category(uuid, text, boolean)', 'execute')
  and not has_function_privilege('anon', 'public.admin_delete_category(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.admin_reorder_categories(uuid[])', 'execute')
  and not has_function_privilege('anon', 'public.admin_create_menu(uuid, text, text, integer)', 'execute')
  and not has_function_privilege('anon', 'public.admin_update_menu(uuid, uuid, text, text, integer, boolean)', 'execute')
  and not has_function_privilege('anon', 'public.admin_delete_menu(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.admin_reorder_menus(uuid, uuid[])', 'execute')
  and not has_function_privilege('anon', 'public.admin_set_menu_image(uuid, text)', 'execute'),
  'anon cannot execute catalog admin RPCs'
);
select ok(
  not has_function_privilege('authenticated', 'private.current_active_admin_id()', 'execute')
  and not has_function_privilege('authenticated', 'private.lock_category_order()', 'execute'),
  'private catalog helpers are not executable by clients'
);

-- Storage bucket
select results_eq(
  $$select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'menu-images'$$,
  $$values (true, 2097152::bigint, array['image/jpeg', 'image/png', 'image/webp'])$$,
  'menu-images bucket is public, 2 MB, JPEG/PNG/WebP only'
);

-- Fixtures
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000c001', 'admin@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000c002', 'staff@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000c003', 'inactive-admin@example.com', 'authenticated', 'authenticated');

insert into public.staff_profiles (auth_user_id, name, email, role, is_active) values
  ('00000000-0000-0000-0000-00000000c001', 'Admin', 'admin@example.com', 'ADMIN', true),
  ('00000000-0000-0000-0000-00000000c002', 'Staff', 'staff@example.com', 'STAFF', true),
  ('00000000-0000-0000-0000-00000000c003', 'Admin Nonaktif', 'inactive-admin@example.com', 'ADMIN', false);

-- Non-Admin callers are rejected
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c002","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.admin_create_category('Minuman')$$, '42501', 'FORBIDDEN', 'staff cannot create categories');
select throws_ok(
  $$select public.admin_create_menu('00000000-0000-0000-0000-000000000000', 'Teh', null, 5000)$$,
  '42501', 'FORBIDDEN', 'staff cannot create menus'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('menu-images', 'menus/x/staff.png')$$,
  '42501', null, 'staff cannot upload menu images'
);
select is((select count(*)::int from public.categories), 0, 'staff cannot read categories through RLS');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.admin_create_category('Minuman')$$, '42501', 'FORBIDDEN', 'inactive admin cannot create categories');
reset role;

-- Active Admin: categories
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}', true);
set local role authenticated;

select throws_ok(
  $$insert into public.categories (name, sort_order) values ('Direct', 1)$$,
  '42501', null, 'admin cannot insert categories directly'
);

create temporary table ids (key text primary key, id uuid) on commit drop;

insert into ids select 'food', (public.admin_create_category('  Makanan  ')).id;
insert into ids select 'drink', (public.admin_create_category('Minuman')).id;
insert into ids select 'dessert', (public.admin_create_category('Penutup')).id;

select results_eq(
  $$select name, sort_order, is_active from public.categories order by sort_order$$,
  $$values ('Makanan'::text, 1, true), ('Minuman', 2, true), ('Penutup', 3, true)$$,
  'categories are trimmed, active, and appended in order'
);
select throws_ok($$select public.admin_create_category('MAKANAN')$$, '23505', 'CATEGORY_NAME_TAKEN', 'category names are unique case-insensitively');
select throws_ok($$select public.admin_create_category('   ')$$, '22023', 'VALIDATION_ERROR', 'blank category name is rejected');
select throws_ok($$select public.admin_create_category(repeat('a', 51))$$, '22023', 'VALIDATION_ERROR', 'category name over 50 chars is rejected');
select lives_ok($$select public.admin_create_category(repeat('b', 50))$$, 'category name of 50 chars is accepted');

select throws_ok(
  format('select public.admin_update_category(%L, %L)', (select id from ids where key = 'drink'), 'makanan'),
  '23505', 'CATEGORY_NAME_TAKEN', 'rename to an existing name is rejected'
);
select throws_ok(
  $$select public.admin_update_category('00000000-0000-0000-0000-000000000000', 'X')$$,
  'P0002', 'CATEGORY_NOT_FOUND', 'unknown category is rejected'
);
select is(
  (public.admin_update_category((select id from ids where key = 'drink'), 'Minuman Dingin')).name,
  'Minuman Dingin',
  'admin renames a category'
);
select is(
  (public.admin_update_category((select id from ids where key = 'drink'), 'Minuman Dingin', true)).updated_at,
  (select updated_at from public.categories where id = (select id from ids where key = 'drink')),
  'no-op category update keeps the row unchanged'
);

-- Active Admin: menus
select throws_ok(
  $$select public.admin_create_menu('00000000-0000-0000-0000-000000000000', 'Teh', null, 5000)$$,
  'P0002', 'CATEGORY_NOT_FOUND', 'menu requires an existing category'
);
select throws_ok(
  format('select public.admin_create_menu(%L, %L, null, 0)', (select id from ids where key = 'food'), 'Nasi'),
  '22023', 'VALIDATION_ERROR', 'price 0 is rejected'
);
select throws_ok(
  format('select public.admin_create_menu(%L, %L, null, 100000000)', (select id from ids where key = 'food'), 'Nasi'),
  '22023', 'VALIDATION_ERROR', 'price above 99,999,999 is rejected'
);
select throws_ok(
  format('select public.admin_create_menu(%L, %L, null, 1000)', (select id from ids where key = 'food'), repeat('n', 101)),
  '22023', 'VALIDATION_ERROR', 'menu name over 100 chars is rejected'
);
select throws_ok(
  format('select public.admin_create_menu(%L, %L, %L, 1000)', (select id from ids where key = 'food'), 'Nasi', repeat('d', 501)),
  '22023', 'VALIDATION_ERROR', 'description over 500 chars is rejected'
);

insert into ids select 'rice', (public.admin_create_menu((select id from ids where key = 'food'), ' Nasi Goreng ', '  Pedas  ', 25000)).id;
insert into ids select 'noodle', (public.admin_create_menu((select id from ids where key = 'food'), 'Mie Goreng', '   ', 22000)).id;
insert into ids select 'soup', (public.admin_create_menu((select id from ids where key = 'food'), 'Soto', null, 20000)).id;
insert into ids select 'tea', (public.admin_create_menu((select id from ids where key = 'drink'), 'Es Teh', null, 5000)).id;
select lives_ok(
  format('select public.admin_create_menu(%L, %L, null, 1000)', (select id from ids where key = 'food'), 'Soto'),
  'menu names are not unique'
);

select results_eq(
  format('select name, description, price, sort_order, is_active from public.menus where category_id = %L order by sort_order', (select id from ids where key = 'food')),
  $$values ('Nasi Goreng'::text, 'Pedas'::text, 25000, 1, true), ('Mie Goreng', null, 22000, 2, true), ('Soto', null, 20000, 3, true), ('Soto', null, 1000, 4, true)$$,
  'menus are trimmed, blank descriptions become null, and appended in order'
);

select throws_ok(
  format('insert into public.menus (category_id, name, price, sort_order) values (%L, %L, 1, 9)', (select id from ids where key = 'food'), 'Direct'),
  '42501', null, 'admin cannot insert menus directly'
);

-- Category deactivation keeps menu status
select is(
  (public.admin_update_category((select id from ids where key = 'food'), null, false)).is_active,
  false,
  'admin deactivates a category'
);
select is(
  (select count(*)::int from public.menus where category_id = (select id from ids where key = 'food') and is_active),
  4,
  'deactivating a category does not change menu status'
);
select lives_ok(
  format('select public.admin_update_category(%L, null, true)', (select id from ids where key = 'food')),
  'admin reactivates a category'
);

select throws_ok(
  format('select public.admin_delete_category(%L)', (select id from ids where key = 'food')),
  '55000', 'CATEGORY_HAS_MENUS', 'category with menus cannot be deleted'
);

-- Menu updates
select is(
  (public.admin_update_menu((select id from ids where key = 'noodle'), null, null, null, null, false)).is_active,
  false,
  'admin deactivates a menu'
);
select is(
  (public.admin_update_menu((select id from ids where key = 'rice'), null, null, '', 27000)).description,
  null,
  'empty description clears it'
);
select is((select price from public.menus where id = (select id from ids where key = 'rice')), 27000, 'admin changes price');
select is(
  (public.admin_update_menu((select id from ids where key = 'rice'), null, 'Nasi Goreng', null, 27000)).updated_at,
  (select updated_at from public.menus where id = (select id from ids where key = 'rice')),
  'no-op menu update keeps the row unchanged'
);
select throws_ok(
  format('select public.admin_update_menu(%L, null, null, null, 0)', (select id from ids where key = 'rice')),
  '22023', 'VALIDATION_ERROR', 'menu update validates price'
);
select throws_ok(
  $$select public.admin_update_menu('00000000-0000-0000-0000-000000000000', null, 'X')$$,
  'P0002', 'MENU_NOT_FOUND', 'unknown menu is rejected'
);
select throws_ok(
  format('select public.admin_update_menu(%L, %L)', (select id from ids where key = 'rice'), '00000000-0000-0000-0000-000000000000'),
  'P0002', 'CATEGORY_NOT_FOUND', 'moving to an unknown category is rejected'
);

select results_eq(
  format(
    'select category_id, sort_order, is_active from public.admin_update_menu(%L, %L)',
    (select id from ids where key = 'noodle'), (select id from ids where key = 'drink')
  ),
  format('values (%L::uuid, 2, false)', (select id from ids where key = 'drink')),
  'moved menu goes to the bottom of the target category and keeps its status'
);

-- Reordering
select throws_ok(
  format('select public.admin_reorder_menus(%L, array[%L]::uuid[])', (select id from ids where key = 'food'), (select id from ids where key = 'rice')),
  '55000', 'REORDER_MISMATCH', 'menu reorder must include every menu in the category'
);
select throws_ok(
  format(
    'select public.admin_reorder_menus(%L, array[%L, %L, %L]::uuid[])',
    (select id from ids where key = 'food'),
    (select id from ids where key = 'rice'), (select id from ids where key = 'rice'), (select id from ids where key = 'soup')
  ),
  '55000', 'REORDER_MISMATCH', 'menu reorder rejects duplicates'
);
select lives_ok(
  format(
    'select public.admin_reorder_menus(%L, (select array_agg(id order by sort_order desc) from public.menus where category_id = %L))',
    (select id from ids where key = 'food'), (select id from ids where key = 'food')
  ),
  'admin reverses menu order'
);
select results_eq(
  format('select sort_order from public.menus where category_id = %L order by sort_order', (select id from ids where key = 'food')),
  $$values (1), (2), (3)$$,
  'menu positions are compacted to 1..n'
);
select is(
  (select sort_order from public.menus where id = (select id from ids where key = 'rice')),
  3,
  'first menu moved to the end'
);

select throws_ok(
  format('select public.admin_reorder_categories(array[%L]::uuid[])', (select id from ids where key = 'food')),
  '55000', 'REORDER_MISMATCH', 'category reorder must include every category'
);
select lives_ok(
  $$select public.admin_reorder_categories((select array_agg(id order by sort_order desc) from public.categories))$$,
  'admin reverses category order'
);
select results_eq(
  $$select name from public.categories order by sort_order limit 2$$,
  $$values (repeat('b', 50)), ('Penutup')$$,
  'category order is persisted'
);

-- Menu images
select throws_ok(
  format('select public.admin_set_menu_image(%L, %L)', (select id from ids where key = 'tea'), 'menus/other/abc.png'),
  '22023', 'VALIDATION_ERROR', 'image path must belong to the menu'
);
select throws_ok(
  format(
    'select public.admin_set_menu_image(%L, %L)',
    (select id from ids where key = 'tea'),
    'menus/' || (select id from ids where key = 'tea') || '/11111111-1111-4111-8111-111111111111.png'
  ),
  '22023', 'VALIDATION_ERROR', 'image path must reference an uploaded object'
);
select lives_ok(
  format(
    $$insert into storage.objects (bucket_id, name) values ('menu-images', %L), ('menu-images', %L)$$,
    'menus/' || (select id from ids where key = 'tea') || '/11111111-1111-4111-8111-111111111111.png',
    'menus/' || (select id from ids where key = 'tea') || '/22222222-2222-4222-8222-222222222222.webp'
  ),
  'admin uploads menu image objects'
);
select is(
  public.admin_set_menu_image(
    (select id from ids where key = 'tea'),
    'menus/' || (select id from ids where key = 'tea') || '/11111111-1111-4111-8111-111111111111.png'
  ),
  null,
  'first image returns no previous path'
);
select is(
  public.admin_set_menu_image(
    (select id from ids where key = 'tea'),
    'menus/' || (select id from ids where key = 'tea') || '/22222222-2222-4222-8222-222222222222.webp'
  ),
  'menus/' || (select id from ids where key = 'tea') || '/11111111-1111-4111-8111-111111111111.png',
  'replacing an image returns the previous path for cleanup'
);
-- Direct SQL deletes are blocked by Storage; objects are removed through the Storage API under this policy.
select ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and cmd = 'DELETE'
      and qual like '%menu-images%' and qual like '%is_active_admin%'
  ),
  'menu image deletion is restricted to active Admins'
);
select is(
  public.admin_set_menu_image((select id from ids where key = 'tea'), null),
  'menus/' || (select id from ids where key = 'tea') || '/22222222-2222-4222-8222-222222222222.webp',
  'removing an image returns the previous path'
);
select is((select image_path from public.menus where id = (select id from ids where key = 'tea')), null, 'menu photo removed');

-- Deletion
select is(
  public.admin_delete_menu((select id from ids where key = 'soup')),
  null,
  'admin deletes a menu without history'
);
select throws_ok(
  format('select public.admin_delete_menu(%L)', (select id from ids where key = 'soup')),
  'P0002', 'MENU_NOT_FOUND', 'deleted menu is gone'
);
select lives_ok(
  format('select public.admin_delete_category(%L)', (select id from ids where key = 'dessert')),
  'admin deletes an empty category'
);
select throws_ok(
  format('select public.admin_delete_category(%L)', (select id from ids where key = 'dessert')),
  'P0002', 'CATEGORY_NOT_FOUND', 'deleted category is gone'
);

reset role;

-- Rows referenced by later history tables can only be deactivated.
create table public.test_catalog_history (
  menu_id uuid references public.menus (id) on delete restrict,
  category_id uuid references public.categories (id) on delete restrict
);
insert into public.test_catalog_history values
  ((select id from ids where key = 'rice'), null),
  (null, (select id from public.categories where name = repeat('b', 50)));

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}', true);
set local role authenticated;
select throws_ok(
  format('select public.admin_delete_menu(%L)', (select id from ids where key = 'rice')),
  '23503', 'MENU_HAS_HISTORY', 'menu with history cannot be deleted'
);
select throws_ok(
  format('select public.admin_delete_category(%L)', (select id from public.categories where name = repeat('b', 50))),
  '23503', 'CATEGORY_HAS_HISTORY', 'category with history cannot be deleted'
);
select is((select count(*)::int from public.categories), 3, 'admin reads categories through RLS');
reset role;

-- Audit trail
select results_eq(
  $$select action, count(*)::int from public.audit_logs where entity_type in ('category', 'menu') group by action order by action$$,
  $$values
    ('CATEGORY_CREATED'::text, 4),
    ('CATEGORY_DELETED', 1),
    ('CATEGORY_REORDERED', 1),
    ('CATEGORY_UPDATED', 3),
    ('MENU_CREATED', 5),
    ('MENU_DELETED', 1),
    ('MENU_IMAGE_REMOVED', 1),
    ('MENU_IMAGE_UPDATED', 2),
    ('MENU_REORDERED', 1),
    ('MENU_UPDATED', 3)$$,
  'every effective change writes exactly one audit row'
);
select is(
  (select count(*)::int from public.audit_logs where entity_type in ('category', 'menu') and actor_staff_id is distinct from (
    select id from public.staff_profiles where auth_user_id = '00000000-0000-0000-0000-00000000c001'
  )),
  0,
  'audit rows record the acting Admin'
);
select is(
  (select before ->> 'price' from public.audit_logs where action = 'MENU_UPDATED' and entity_id = (select id from ids where key = 'rice') and after ->> 'price' = '27000'),
  '25000',
  'price changes are audited with before/after values'
);
select ok(
  (select before is not null and after is null from public.audit_logs where action = 'MENU_DELETED'),
  'menu deletion audits the removed row'
);

-- Constraints hold even for privileged writes
select throws_ok(
  format('update public.menus set image_path = %L where id = %L', 'menus/x/y.png', (select id from ids where key = 'tea')),
  '23514', null, 'image path must follow menus/<menu id>/<uuid>.<ext>'
);
select throws_ok(
  format('update public.menus set sort_order = 1 where id = %L', (select id from ids where key = 'rice')),
  '23505', null, 'menu positions are unique within a category'
);
select throws_ok(
  format('update public.categories set id = gen_random_uuid() where id = %L', (select id from ids where key = 'food')),
  '55000', null, 'category id is immutable'
);

select * from finish();
rollback;
