-- Restaurant settings singleton (operating hours and temporary close), its
-- sanitized public projection for customers, and the Admin RPCs that change
-- them together with an audit row in the same transaction.
--
-- A temporary close is active only while now() < temporary_close_until. The
-- RPC stores the next opening time there, so the close lapses automatically at
-- the next opening without a scheduled job.

create type public.temporary_close_reason as enum (
  'OUT_OF_STOCK',
  'OPERATIONAL_ISSUE',
  'EMERGENCY',
  'OTHER'
);

create table public.restaurant_settings (
  id boolean primary key default true,
  timezone text not null default 'Asia/Jakarta',
  opening_time time,
  closing_time time,
  temporary_close_reason public.temporary_close_reason,
  temporary_close_reason_other text,
  temporarily_closed_at timestamptz,
  temporary_close_until timestamptz,
  updated_by uuid references public.staff_profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint restaurant_settings_singleton check (id),
  constraint restaurant_settings_timezone check (timezone = 'Asia/Jakarta'),
  constraint restaurant_settings_hours check (
    (opening_time is null and closing_time is null)
    or (
      opening_time is not null
      and closing_time is not null
      and opening_time <> closing_time
      and extract(second from opening_time) = 0
      and extract(second from closing_time) = 0
    )
  ),
  constraint restaurant_settings_temporary_close check (
    (
      temporary_close_reason is null
      and temporarily_closed_at is null
      and temporary_close_until is null
    )
    or (
      temporary_close_reason is not null
      and temporarily_closed_at is not null
      and temporary_close_until > temporarily_closed_at
    )
  ),
  constraint restaurant_settings_reason_other check (
    (temporary_close_reason is distinct from 'OTHER' and temporary_close_reason_other is null)
    or (
      temporary_close_reason = 'OTHER'
      and temporary_close_reason_other = btrim(temporary_close_reason_other)
      and char_length(temporary_close_reason_other) between 1 and 200
    )
  )
);

-- Customer-safe copy of the settings row: no staff identifiers or audit data.
create table public.restaurant_public_status (
  id boolean primary key default true,
  opening_time time,
  closing_time time,
  temporary_close_reason public.temporary_close_reason,
  temporary_close_reason_other text,
  temporary_close_until timestamptz,
  updated_at timestamptz not null,
  constraint restaurant_public_status_singleton check (id)
);

create function private.sync_restaurant_public_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  insert into public.restaurant_public_status (
    id, opening_time, closing_time, temporary_close_reason,
    temporary_close_reason_other, temporary_close_until, updated_at
  )
  values (
    new.id, new.opening_time, new.closing_time, new.temporary_close_reason,
    new.temporary_close_reason_other, new.temporary_close_until, new.updated_at
  )
  on conflict (id) do update
  set opening_time = excluded.opening_time,
      closing_time = excluded.closing_time,
      temporary_close_reason = excluded.temporary_close_reason,
      temporary_close_reason_other = excluded.temporary_close_reason_other,
      temporary_close_until = excluded.temporary_close_until,
      updated_at = excluded.updated_at;
  return null;
end;
$$;

-- First opening strictly after p_now in Asia/Jakarta. Mirrors getNextOpeningAt
-- in src/lib/time/operating-hours.ts: at or after today's opening time the
-- next opening is tomorrow, otherwise it is today.
create function private.next_opening_after(p_opening_time time, p_now timestamptz)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select (
    (
      (p_now at time zone 'Asia/Jakarta')::date
      + case when (p_now at time zone 'Asia/Jakarta')::time >= p_opening_time then 1 else 0 end
    ) + p_opening_time
  ) at time zone 'Asia/Jakarta'
$$;

revoke all on function private.sync_restaurant_public_status() from public, anon, authenticated;
revoke all on function private.next_opening_after(time, timestamptz) from public, anon, authenticated;

create trigger restaurant_settings_set_updated_at
before update on public.restaurant_settings
for each row execute function public.set_updated_at();

create trigger restaurant_settings_sync_public_status
after insert or update on public.restaurant_settings
for each row execute function private.sync_restaurant_public_status();

create trigger restaurant_settings_reject_delete
before delete on public.restaurant_settings
for each row execute function private.reject_mutation();

create trigger restaurant_public_status_reject_delete
before delete on public.restaurant_public_status
for each row execute function private.reject_mutation();

-- Hours are not configured until an Admin saves them.
insert into public.restaurant_settings (id) values (true);

-- Row level security: active staff read settings; anyone reads the public
-- projection; all writes use the RPCs below.
alter table public.restaurant_settings enable row level security;
alter table public.restaurant_public_status enable row level security;

revoke all on table public.restaurant_settings from public, anon, authenticated;
revoke all on table public.restaurant_public_status from public, anon, authenticated;

grant select on table public.restaurant_settings to authenticated;
grant select on table public.restaurant_public_status to anon, authenticated;

create policy "Active staff can read restaurant settings"
on public.restaurant_settings
for select
to authenticated
using ((select private.is_active_staff()));

create policy "Anyone can read the restaurant public status"
on public.restaurant_public_status
for select
to anon, authenticated
using (true);

alter publication supabase_realtime add table public.restaurant_public_status;

-- Admin RPCs. Stable error contract (message / SQLSTATE):
--   FORBIDDEN 42501, INVALID_OPERATING_HOURS 22023,
--   INVALID_TEMPORARY_CLOSE_REASON 22023, OPERATING_HOURS_NOT_CONFIGURED 55000,
--   ALREADY_TEMPORARILY_CLOSED 55000, NOT_TEMPORARILY_CLOSED 55000.

-- An active temporary close is re-anchored to the next opening under the new
-- hours. Saving unchanged hours writes no audit row.
create function public.admin_update_operating_hours(p_opening_time time, p_closing_time time)
returns public.restaurant_settings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid;
  v_before public.restaurant_settings;
  v_after public.restaurant_settings;
begin
  if not private.is_active_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if p_opening_time is null
     or p_closing_time is null
     or p_opening_time = p_closing_time
     or extract(second from p_opening_time) <> 0
     or extract(second from p_closing_time) <> 0 then
    raise exception 'INVALID_OPERATING_HOURS' using errcode = '22023';
  end if;

  select * into v_before from public.restaurant_settings where id for update;

  if v_before.opening_time is not distinct from p_opening_time
     and v_before.closing_time is not distinct from p_closing_time then
    return v_before;
  end if;

  select sp.id into v_actor_id
  from public.staff_profiles sp
  where sp.auth_user_id = (select auth.uid()) and sp.is_active;

  update public.restaurant_settings
  set opening_time = p_opening_time,
      closing_time = p_closing_time,
      temporary_close_until = case
        when temporary_close_until > now() then private.next_opening_after(p_opening_time, now())
        else temporary_close_until
      end,
      updated_by = v_actor_id
  where id
  returning * into v_after;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (v_actor_id, 'OPERATING_HOURS_UPDATED', 'restaurant_settings', null, to_jsonb(v_before), to_jsonb(v_after));

  return v_after;
end;
$$;

create function public.admin_temporarily_close_restaurant(
  p_reason public.temporary_close_reason,
  p_reason_other text default null
)
returns public.restaurant_settings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid;
  v_reason_other text := nullif(btrim(p_reason_other), '');
  v_before public.restaurant_settings;
  v_after public.restaurant_settings;
begin
  if not private.is_active_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if p_reason is null
     or (p_reason = 'OTHER' and (v_reason_other is null or char_length(v_reason_other) > 200))
     or (p_reason <> 'OTHER' and v_reason_other is not null) then
    raise exception 'INVALID_TEMPORARY_CLOSE_REASON' using errcode = '22023';
  end if;

  select * into v_before from public.restaurant_settings where id for update;

  if v_before.opening_time is null then
    raise exception 'OPERATING_HOURS_NOT_CONFIGURED' using errcode = '55000';
  end if;

  if v_before.temporary_close_until > now() then
    raise exception 'ALREADY_TEMPORARILY_CLOSED' using errcode = '55000';
  end if;

  select sp.id into v_actor_id
  from public.staff_profiles sp
  where sp.auth_user_id = (select auth.uid()) and sp.is_active;

  update public.restaurant_settings
  set temporary_close_reason = p_reason,
      temporary_close_reason_other = v_reason_other,
      temporarily_closed_at = now(),
      temporary_close_until = private.next_opening_after(opening_time, now()),
      updated_by = v_actor_id
  where id
  returning * into v_after;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (v_actor_id, 'RESTAURANT_TEMPORARILY_CLOSED', 'restaurant_settings', null, to_jsonb(v_before), to_jsonb(v_after));

  return v_after;
end;
$$;

create function public.admin_reopen_restaurant()
returns public.restaurant_settings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid;
  v_before public.restaurant_settings;
  v_after public.restaurant_settings;
begin
  if not private.is_active_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select * into v_before from public.restaurant_settings where id for update;

  if v_before.temporary_close_until is null or v_before.temporary_close_until <= now() then
    raise exception 'NOT_TEMPORARILY_CLOSED' using errcode = '55000';
  end if;

  select sp.id into v_actor_id
  from public.staff_profiles sp
  where sp.auth_user_id = (select auth.uid()) and sp.is_active;

  update public.restaurant_settings
  set temporary_close_reason = null,
      temporary_close_reason_other = null,
      temporarily_closed_at = null,
      temporary_close_until = null,
      updated_by = v_actor_id
  where id
  returning * into v_after;

  insert into public.audit_logs (actor_staff_id, action, entity_type, entity_id, before, after)
  values (v_actor_id, 'RESTAURANT_REOPENED', 'restaurant_settings', null, to_jsonb(v_before), to_jsonb(v_after));

  return v_after;
end;
$$;

revoke all on function public.admin_update_operating_hours(time, time) from public, anon, authenticated;
revoke all on function public.admin_temporarily_close_restaurant(public.temporary_close_reason, text) from public, anon, authenticated;
revoke all on function public.admin_reopen_restaurant() from public, anon, authenticated;
grant execute on function public.admin_update_operating_hours(time, time) to authenticated;
grant execute on function public.admin_temporarily_close_restaurant(public.temporary_close_reason, text) to authenticated;
grant execute on function public.admin_reopen_restaurant() to authenticated;