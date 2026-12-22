-- One-time bootstrap of the first ADMIN profile.
--
-- An operator first creates or invites the Auth user (Studio / Dashboard), then
-- runs this function from the SQL editor. It never creates Auth users or
-- handles passwords. Once any ADMIN profile exists (active or inactive) it
-- refuses to run, so it cannot be reused to take over an installation; later
-- Admin/Staff accounts go through the authorized server-side Admin flow.

create function private.bootstrap_first_admin(p_email text, p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_name text := btrim(coalesce(p_name, ''));
  v_auth_user_id uuid;
  v_profile_id uuid;
begin
  if v_email = '' then
    raise exception 'Email is required' using errcode = '22023';
  end if;

  if v_name = '' then
    raise exception 'Name is required' using errcode = '22023';
  end if;

  -- Serialize concurrent bootstrap attempts so only one Admin can be created.
  perform pg_advisory_xact_lock(hashtext('private.bootstrap_first_admin'));

  if exists (select 1 from public.staff_profiles where role = 'ADMIN') then
    raise exception 'An Admin profile already exists; bootstrap is disabled'
      using errcode = '55000';
  end if;

  select u.id into v_auth_user_id
  from auth.users u
  where lower(u.email) = v_email;

  if v_auth_user_id is null then
    raise exception 'No Auth user found with that email; create or invite it first'
      using errcode = 'P0002';
  end if;

  if exists (select 1 from public.staff_profiles where auth_user_id = v_auth_user_id) then
    raise exception 'This Auth user already has a staff profile' using errcode = '23505';
  end if;

  insert into public.staff_profiles (auth_user_id, name, email, role)
  values (v_auth_user_id, v_name, v_email, 'ADMIN')
  returning id into v_profile_id;

  return v_profile_id;
end;
$$;

revoke all on function private.bootstrap_first_admin(text, text) from public, anon, authenticated;
grant usage on schema private to service_role;
grant execute on function private.bootstrap_first_admin(text, text) to service_role;