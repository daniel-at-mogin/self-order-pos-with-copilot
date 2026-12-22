-- Staff identity: one profile per Supabase Auth user, with an ADMIN or STAFF role.
-- Profiles are provisioned and changed only by trusted server flows; browser
-- sessions may read their own row so the app can check role and active status.

create type public.staff_role as enum ('ADMIN', 'STAFF');

create table public.staff_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users (id) on delete restrict,
  name text not null,
  email text not null,
  role public.staff_role not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_profiles_name_not_blank check (name = btrim(name) and name <> ''),
  constraint staff_profiles_email_normalized check (email = lower(btrim(email)) and email <> '')
);

create unique index staff_profiles_email_key on public.staff_profiles (email);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

create trigger staff_profiles_set_updated_at
before update on public.staff_profiles
for each row execute function public.set_updated_at();

alter table public.staff_profiles enable row level security;

revoke all on table public.staff_profiles from public, anon, authenticated;
grant select on table public.staff_profiles to authenticated;

create policy "Staff can read their own profile"
on public.staff_profiles
for select
to authenticated
using (auth_user_id = (select auth.uid()));
