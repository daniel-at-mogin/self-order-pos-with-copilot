-- Catalog categories and menus with manual ordering, active states, and menu
-- photos in the public `menu-images` Storage bucket.
--
-- Admin writes go through the SECURITY DEFINER RPCs below so each change and
-- its audit row commit atomically. Clients have no direct write grants.
-- Anonymous catalog reads are added by the Phase 3 public catalog task.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sort_order integer not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_name_format check (name = btrim(name) and char_length(name) between 1 and 50),
  constraint categories_sort_order_positive check (sort_order >= 1),
  -- Deferrable so a single reorder statement may permute positions.
  constraint categories_sort_order_unique unique (sort_order) deferrable initially immediate
);

create unique index categories_name_unique_idx on public.categories (lower(name));

create table public.menus (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null,
  description text,
  price integer not null,
  image_path text,
  is_active boolean not null default true,
  sort_order integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint menus_name_format check (name = btrim(name) and char_length(name) between 1 and 100),
  constraint menus_description_format check (
    description is null or (description = btrim(description) and char_length(description) between 1 and 500)
  ),
  constraint menus_price_range check (price between 1 and 99999999),
  constraint menus_image_path_format check (
    image_path is null
    or image_path ~ ('^menus/' || id::text || '/[0-9a-f-]{36}\.(jpg|png|webp)$')
  ),
  constraint menus_sort_order_positive check (sort_order >= 1),
  constraint menus_category_sort_order_unique unique (category_id, sort_order) deferrable initially immediate
);

create index menus_category_active_sort_idx on public.menus (category_id, is_active, sort_order);

create function private.catalog_guard_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id or new.created_at is distinct from old.created_at then
    raise exception 'id and created_at are immutable' using errcode = '55000';
  end if;
  return new;
end;
$$;

revoke all on function private.catalog_guard_update() from public, anon, authenticated;

create trigger categories_guard_update
before update on public.categories
for each row execute function private.catalog_guard_update();

create trigger categories_set_updated_at
before update on public.categories
for each row execute function public.set_updated_at();

create trigger menus_guard_update
before update on public.menus
for each row execute function private.catalog_guard_update();

create trigger menus_set_updated_at
before update on public.menus
for each row execute function public.set_updated_at();

alter table public.categories enable row level security;
alter table public.menus enable row level security;

revoke all on table public.categories from public, anon, authenticated;
revoke all on table public.menus from public, anon, authenticated;

grant select on table public.categories to authenticated;
grant select on table public.menus to authenticated;

create policy "Active Admin can read categories"
on public.categories
for select
to authenticated
using ((select private.is_active_admin()));

create policy "Active Admin can read menus"
on public.menus
for select
to authenticated
using ((select private.is_active_admin()));

-- Menu photo bucket. Public object URLs serve the catalog; reads bypass RLS for
-- public buckets, so the only SELECT policy is the Admin one that Storage needs
-- for overwrite/delete. No anonymous listing is possible.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Active Admin can read menu image objects"
on storage.objects
for select
to authenticated
using (bucket_id = 'menu-images' and (select private.is_active_admin()));

create policy "Active Admin can upload menu images"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'menu-images' and (select private.is_active_admin()));

create policy "Active Admin can update menu images"
on storage.objects
for update
to authenticated
using (bucket_id = 'menu-images' and (select private.is_active_admin()))
with check (bucket_id = 'menu-images' and (select private.is_active_admin()));

create policy "Active Admin can delete menu images"
on storage.objects
for delete
to authenticated
using (bucket_id = 'menu-images' and (select private.is_active_admin()));

-- Shared helpers for the RPCs below.
create function private.current_active_admin_id()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  select sp.id into v_id
  from public.staff_profiles sp
  where sp.auth_user_id = (select auth.uid()) and sp.is_active and sp.role = 'ADMIN';
  if v_id is null then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return v_id;
end;
$$;

-- Serializes category create/reorder so sort positions are assigned without races.
create function private.lock_category_order()
returns void
language sql
set search_path = ''
as $$
  select pg_advisory_xact_lock(hashtextextended('public.categories.sort_order', 0));
$$;

revoke all on function private.current_active_admin_id() from public, anon, authenticated;
revoke all on function private.lock_category_order() from public, anon, authenticated;

-- Admin RPCs. Stable error contract (message / SQLSTATE):
--   FORBIDDEN 42501; VALIDATION_ERROR 22023; CATEGORY_NOT_FOUND, MENU_NOT_FOUND P0002;
--   CATEGORY_NAME_TAKEN 23505; CATEGORY_HAS_MENUS, REORDER_MISMATCH 55000;
--   CATEGORY_HAS_HISTORY, MENU_HAS_HISTORY 23503 (rows referenced by later history tables).
create function public.admin_create_category(p_name text)
returns public.categories
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := private.current_active_admin_id();
  v_name text := btrim(coalesce(p_name, ''));
  v_row public.categories;
begin
  if char_length(v_name) not between 1 and 50 then
    raise exception 'VALIDATION_ERROR' using errcode = '22023';
  end if;

  perform private.lock_category_order();

  begin
    insert into public.categories (name, sort_order)
    values (v_name, (select coalesce(max(c.sort_order), 0) + 1 from public.categories c))
    returning * into v_row;
  exception when unique_violation then
    raise exception 'CATEGORY_NAME_TAKEN' using errcode = '23505';
  end;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (v_actor_id, 'CATEGORY_CREATED', 'category', v_row.id, null, to_jsonb(v_row));

  return v_row;
end;
$$;

-- Null arguments leave the field unchanged. A no-op update writes no audit row.
-- Deactivating a category hides its menus from customers without changing menu status.
create function public.admin_update_category(
  p_id uuid,
  p_name text default null,
  p_is_active boolean default null
)
returns public.categories
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := private.current_active_admin_id();
  v_name text := btrim(p_name);
  v_before public.categories;
  v_after public.categories;
begin
  if v_name is not null and char_length(v_name) not between 1 and 50 then
    raise exception 'VALIDATION_ERROR' using errcode = '22023';
  end if;

  select * into v_before from public.categories where id = p_id for update;
  if not found then
    raise exception 'CATEGORY_NOT_FOUND' using errcode = 'P0002';
  end if;

  if coalesce(v_name, v_before.name) = v_before.name
     and coalesce(p_is_active, v_before.is_active) = v_before.is_active then
    return v_before;
  end if;

  begin
    update public.categories
    set name = coalesce(v_name, name),
        is_active = coalesce(p_is_active, is_active)
    where id = p_id
    returning * into v_after;
  exception when unique_violation then
    raise exception 'CATEGORY_NAME_TAKEN' using errcode = '23505';
  end;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (v_actor_id, 'CATEGORY_UPDATED', 'category', v_after.id, to_jsonb(v_before), to_jsonb(v_after));

  return v_after;
end;
$$;

create function public.admin_delete_category(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := private.current_active_admin_id();
  v_before public.categories;
begin
  select * into v_before from public.categories where id = p_id for update;
  if not found then
    raise exception 'CATEGORY_NOT_FOUND' using errcode = 'P0002';
  end if;

  if exists (select 1 from public.menus m where m.category_id = p_id) then
    raise exception 'CATEGORY_HAS_MENUS' using errcode = '55000';
  end if;

  begin
    delete from public.categories where id = p_id;
  exception when foreign_key_violation then
    raise exception 'CATEGORY_HAS_HISTORY' using errcode = '23503';
  end;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (v_actor_id, 'CATEGORY_DELETED', 'category', v_before.id, to_jsonb(v_before), null);
end;
$$;

-- p_ids must list every category exactly once. Positions become 1..n.
create function public.admin_reorder_categories(p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := private.current_active_admin_id();
  v_before uuid[];
begin
  perform private.lock_category_order();

  select coalesce(array_agg(c.id order by c.sort_order), '{}') into v_before
  from public.categories c;

  if p_ids is null
     or cardinality(p_ids) <> cardinality(v_before)
     or (select count(distinct x) from unnest(p_ids) as x) <> cardinality(v_before)
     or exists (select 1 from unnest(p_ids) as x where not x = any (v_before)) then
    raise exception 'REORDER_MISMATCH' using errcode = '55000';
  end if;

  if p_ids = v_before then
    return;
  end if;

  update public.categories c
  set sort_order = o.position
  from unnest(p_ids) with ordinality as o(id, position)
  where c.id = o.id and c.sort_order <> o.position;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (
    v_actor_id, 'CATEGORY_REORDERED', 'category', null,
    jsonb_build_object('order', to_jsonb(v_before)),
    jsonb_build_object('order', to_jsonb(p_ids))
  );
end;
$$;

create function public.admin_create_menu(
  p_category_id uuid,
  p_name text,
  p_description text,
  p_price integer
)
returns public.menus
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := private.current_active_admin_id();
  v_name text := btrim(coalesce(p_name, ''));
  v_description text := nullif(btrim(p_description), '');
  v_row public.menus;
begin
  if char_length(v_name) not between 1 and 100
     or char_length(v_description) > 500
     or p_price is null or p_price not between 1 and 99999999 then
    raise exception 'VALIDATION_ERROR' using errcode = '22023';
  end if;

  -- Locking the category serializes menu positions within it and blocks a concurrent delete.
  perform 1 from public.categories where id = p_category_id for update;
  if not found then
    raise exception 'CATEGORY_NOT_FOUND' using errcode = 'P0002';
  end if;

  insert into public.menus (category_id, name, description, price, sort_order)
  values (
    p_category_id, v_name, v_description, p_price,
    (select coalesce(max(m.sort_order), 0) + 1 from public.menus m where m.category_id = p_category_id)
  )
  returning * into v_row;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (v_actor_id, 'MENU_CREATED', 'menu', v_row.id, null, to_jsonb(v_row));

  return v_row;
end;
$$;

-- Null arguments leave the field unchanged; an empty p_description clears it.
-- Moving to another category places the menu at the bottom and keeps its status.
create function public.admin_update_menu(
  p_id uuid,
  p_category_id uuid default null,
  p_name text default null,
  p_description text default null,
  p_price integer default null,
  p_is_active boolean default null
)
returns public.menus
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := private.current_active_admin_id();
  v_name text := btrim(p_name);
  v_description text := btrim(p_description);
  v_before public.menus;
  v_after public.menus;
  v_category_id uuid;
  v_sort_order integer;
begin
  if (v_name is not null and char_length(v_name) not between 1 and 100)
     or char_length(v_description) > 500
     or (p_price is not null and p_price not between 1 and 99999999) then
    raise exception 'VALIDATION_ERROR' using errcode = '22023';
  end if;

  select * into v_before from public.menus where id = p_id;
  if not found then
    raise exception 'MENU_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_category_id := coalesce(p_category_id, v_before.category_id);

  -- Lock both categories in a stable order before the menu row to avoid deadlocks.
  perform 1 from public.categories
  where id in (v_before.category_id, v_category_id)
  order by id
  for update;
  if not exists (select 1 from public.categories where id = v_category_id) then
    raise exception 'CATEGORY_NOT_FOUND' using errcode = 'P0002';
  end if;

  select * into v_before from public.menus where id = p_id for update;
  if not found then
    raise exception 'MENU_NOT_FOUND' using errcode = 'P0002';
  end if;

  if p_description is not null then
    v_description := nullif(v_description, '');
  else
    v_description := v_before.description;
  end if;

  if v_category_id = v_before.category_id
     and coalesce(v_name, v_before.name) = v_before.name
     and v_description is not distinct from v_before.description
     and coalesce(p_price, v_before.price) = v_before.price
     and coalesce(p_is_active, v_before.is_active) = v_before.is_active then
    return v_before;
  end if;

  v_sort_order := v_before.sort_order;
  if v_category_id <> v_before.category_id then
    select coalesce(max(m.sort_order), 0) + 1 into v_sort_order
    from public.menus m where m.category_id = v_category_id;
  end if;

  update public.menus
  set category_id = v_category_id,
      sort_order = v_sort_order,
      name = coalesce(v_name, name),
      description = v_description,
      price = coalesce(p_price, price),
      is_active = coalesce(p_is_active, is_active)
  where id = p_id
  returning * into v_after;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (v_actor_id, 'MENU_UPDATED', 'menu', v_after.id, to_jsonb(v_before), to_jsonb(v_after));

  return v_after;
end;
$$;

-- Returns the deleted menu's image path so the caller can remove the object.
create function public.admin_delete_menu(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := private.current_active_admin_id();
  v_before public.menus;
begin
  select * into v_before from public.menus where id = p_id for update;
  if not found then
    raise exception 'MENU_NOT_FOUND' using errcode = 'P0002';
  end if;

  begin
    delete from public.menus where id = p_id;
  exception when foreign_key_violation then
    raise exception 'MENU_HAS_HISTORY' using errcode = '23503';
  end;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (v_actor_id, 'MENU_DELETED', 'menu', v_before.id, to_jsonb(v_before), null);

  return v_before.image_path;
end;
$$;

-- p_ids must list every menu in the category exactly once. Positions become 1..n.
create function public.admin_reorder_menus(p_category_id uuid, p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := private.current_active_admin_id();
  v_before uuid[];
begin
  perform 1 from public.categories where id = p_category_id for update;
  if not found then
    raise exception 'CATEGORY_NOT_FOUND' using errcode = 'P0002';
  end if;

  select coalesce(array_agg(m.id order by m.sort_order), '{}') into v_before
  from public.menus m where m.category_id = p_category_id;

  if p_ids is null
     or cardinality(p_ids) <> cardinality(v_before)
     or (select count(distinct x) from unnest(p_ids) as x) <> cardinality(v_before)
     or exists (select 1 from unnest(p_ids) as x where not x = any (v_before)) then
    raise exception 'REORDER_MISMATCH' using errcode = '55000';
  end if;

  if p_ids = v_before then
    return;
  end if;

  update public.menus m
  set sort_order = o.position
  from unnest(p_ids) with ordinality as o(id, position)
  where m.id = o.id and m.sort_order <> o.position;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (
    v_actor_id, 'MENU_REORDERED', 'category', p_category_id,
    jsonb_build_object('order', to_jsonb(v_before)),
    jsonb_build_object('order', to_jsonb(p_ids))
  );
end;
$$;

-- Points the menu at an already-uploaded object (or null to remove the photo) and
-- returns the previous path so the caller deletes the old object only afterwards.
create function public.admin_set_menu_image(p_id uuid, p_image_path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := private.current_active_admin_id();
  v_before public.menus;
  v_after public.menus;
begin
  select * into v_before from public.menus where id = p_id for update;
  if not found then
    raise exception 'MENU_NOT_FOUND' using errcode = 'P0002';
  end if;

  if p_image_path is not null and (
    p_image_path !~ ('^menus/' || p_id::text || '/[0-9a-f-]{36}\.(jpg|png|webp)$')
    or not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'menu-images' and o.name = p_image_path
    )
  ) then
    raise exception 'VALIDATION_ERROR' using errcode = '22023';
  end if;

  if p_image_path is not distinct from v_before.image_path then
    return v_before.image_path;
  end if;

  update public.menus set image_path = p_image_path where id = p_id
  returning * into v_after;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (
    v_actor_id,
    case when p_image_path is null then 'MENU_IMAGE_REMOVED' else 'MENU_IMAGE_UPDATED' end,
    'menu', p_id,
    jsonb_build_object('image_path', v_before.image_path),
    jsonb_build_object('image_path', v_after.image_path)
  );

  return v_before.image_path;
end;
$$;

revoke all on function public.admin_create_category(text) from public, anon, authenticated;
revoke all on function public.admin_update_category(uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.admin_delete_category(uuid) from public, anon, authenticated;
revoke all on function public.admin_reorder_categories(uuid[]) from public, anon, authenticated;
revoke all on function public.admin_create_menu(uuid, text, text, integer) from public, anon, authenticated;
revoke all on function public.admin_update_menu(uuid, uuid, text, text, integer, boolean) from public, anon, authenticated;
revoke all on function public.admin_delete_menu(uuid) from public, anon, authenticated;
revoke all on function public.admin_reorder_menus(uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.admin_set_menu_image(uuid, text) from public, anon, authenticated;

grant execute on function public.admin_create_category(text) to authenticated;
grant execute on function public.admin_update_category(uuid, text, boolean) to authenticated;
grant execute on function public.admin_delete_category(uuid) to authenticated;
grant execute on function public.admin_reorder_categories(uuid[]) to authenticated;
grant execute on function public.admin_create_menu(uuid, text, text, integer) to authenticated;
grant execute on function public.admin_update_menu(uuid, uuid, text, text, integer, boolean) to authenticated;
grant execute on function public.admin_delete_menu(uuid) to authenticated;
grant execute on function public.admin_reorder_menus(uuid, uuid[]) to authenticated;
grant execute on function public.admin_set_menu_image(uuid, text) to authenticated;
