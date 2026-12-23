-- Dining tables with permanent QR identifiers, a registry that prevents table
-- numbers from ever being reused, and the append-only audit log.
--
-- Admin writes go through the SECURITY DEFINER RPCs below so the change and
-- its audit row commit atomically. Tables are never hard-deleted; Admin
-- deactivates them instead.

create table public.dining_tables (
  id uuid primary key default gen_random_uuid(),
  table_code uuid not null unique default gen_random_uuid(),
  table_number integer not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dining_tables_number_range check (table_number between 1 and 999)
);

-- Every number ever assigned to any table. The primary key makes a retired
-- number permanently unavailable, even to the table that previously used it.
create table public.dining_table_numbers (
  table_number integer primary key,
  table_id uuid not null references public.dining_tables (id) on delete restrict,
  assigned_at timestamptz not null default now(),
  retired_at timestamptz,
  constraint dining_table_numbers_range check (table_number between 1 and 999)
);

create index dining_table_numbers_table_id_idx on public.dining_table_numbers (table_id);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_staff_id uuid references public.staff_profiles (id) on delete restrict,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint audit_logs_action_format check (action ~ '^[A-Z][A-Z_]*$'),
  constraint audit_logs_entity_type_format check (entity_type ~ '^[a-z][a-z_]*$')
);

create index audit_logs_created_at_idx on public.audit_logs (created_at);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);

-- Shared guard for rows that must never be modified or removed.
create function private.reject_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception '% on %.% is not allowed', tg_op, tg_table_schema, tg_table_name
    using errcode = '55000';
end;
$$;

create function private.dining_tables_guard_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id or new.table_code is distinct from old.table_code then
    raise exception 'Table id and table_code are immutable' using errcode = '55000';
  end if;
  if new.created_at is distinct from old.created_at then
    raise exception 'created_at is immutable' using errcode = '55000';
  end if;
  return new;
end;
$$;

create function private.dining_tables_register_number()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.table_number = old.table_number then
      return null;
    end if;
    update public.dining_table_numbers
    set retired_at = now()
    where table_number = old.table_number;
  end if;

  insert into public.dining_table_numbers (table_number, table_id)
  values (new.table_number, new.id);
  return null;
end;
$$;

revoke all on function private.reject_mutation() from public, anon, authenticated;
revoke all on function private.dining_tables_guard_update() from public, anon, authenticated;
revoke all on function private.dining_tables_register_number() from public, anon, authenticated;

create trigger dining_tables_guard_update
before update on public.dining_tables
for each row execute function private.dining_tables_guard_update();

create trigger dining_tables_set_updated_at
before update on public.dining_tables
for each row execute function public.set_updated_at();

create trigger dining_tables_register_number
after insert or update of table_number on public.dining_tables
for each row execute function private.dining_tables_register_number();

create trigger dining_tables_reject_delete
before delete on public.dining_tables
for each row execute function private.reject_mutation();

create trigger dining_table_numbers_reject_delete
before delete on public.dining_table_numbers
for each row execute function private.reject_mutation();

create trigger audit_logs_append_only
before update or delete on public.audit_logs
for each row execute function private.reject_mutation();

-- Row level security: Admin can read tables directly; all writes use RPCs.
alter table public.dining_tables enable row level security;
alter table public.dining_table_numbers enable row level security;
alter table public.audit_logs enable row level security;

revoke all on table public.dining_tables from public, anon, authenticated;
revoke all on table public.dining_table_numbers from public, anon, authenticated;
revoke all on table public.audit_logs from public, anon, authenticated;

grant select on table public.dining_tables to authenticated;

create policy "Active Admin can read dining tables"
on public.dining_tables
for select
to authenticated
using ((select private.is_active_admin()));

-- Admin RPCs. Stable error contract (message / SQLSTATE):
--   FORBIDDEN 42501, INVALID_TABLE_NUMBER 22023, TABLE_NOT_FOUND P0002,
--   TABLE_NUMBER_UNAVAILABLE 23505.
create function public.admin_create_dining_table(p_table_number integer)
returns public.dining_tables
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid;
  v_row public.dining_tables;
begin
  if not private.is_active_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if p_table_number is null or p_table_number not between 1 and 999 then
    raise exception 'INVALID_TABLE_NUMBER' using errcode = '22023';
  end if;

  select sp.id into v_actor_id
  from public.staff_profiles sp
  where sp.auth_user_id = (select auth.uid()) and sp.is_active;

  begin
    insert into public.dining_tables (table_number)
    values (p_table_number)
    returning * into v_row;
  exception when unique_violation then
    raise exception 'TABLE_NUMBER_UNAVAILABLE' using errcode = '23505';
  end;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (v_actor_id, 'TABLE_CREATED', 'dining_table', v_row.id, null, to_jsonb(v_row));

  return v_row;
end;
$$;

-- Null arguments leave the field unchanged. A no-op update writes no audit row.
create function public.admin_update_dining_table(
  p_id uuid,
  p_table_number integer default null,
  p_is_active boolean default null
)
returns public.dining_tables
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid;
  v_before public.dining_tables;
  v_after public.dining_tables;
begin
  if not private.is_active_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if p_table_number is not null and p_table_number not between 1 and 999 then
    raise exception 'INVALID_TABLE_NUMBER' using errcode = '22023';
  end if;

  select * into v_before
  from public.dining_tables
  where id = p_id
  for update;

  if not found then
    raise exception 'TABLE_NOT_FOUND' using errcode = 'P0002';
  end if;

  if coalesce(p_table_number, v_before.table_number) = v_before.table_number
     and coalesce(p_is_active, v_before.is_active) = v_before.is_active then
    return v_before;
  end if;

  select sp.id into v_actor_id
  from public.staff_profiles sp
  where sp.auth_user_id = (select auth.uid()) and sp.is_active;

  begin
    update public.dining_tables
    set table_number = coalesce(p_table_number, table_number),
        is_active = coalesce(p_is_active, is_active)
    where id = p_id
    returning * into v_after;
  exception when unique_violation then
    raise exception 'TABLE_NUMBER_UNAVAILABLE' using errcode = '23505';
  end;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (v_actor_id, 'TABLE_UPDATED', 'dining_table', v_after.id, to_jsonb(v_before), to_jsonb(v_after));

  return v_after;
end;
$$;

revoke all on function public.admin_create_dining_table(integer) from public, anon, authenticated;
revoke all on function public.admin_update_dining_table(uuid, integer, boolean) from public, anon, authenticated;
grant execute on function public.admin_create_dining_table(integer) to authenticated;
grant execute on function public.admin_update_dining_table(uuid, integer, boolean) to authenticated;