-- =============================================================================
-- Dev seed (idempotent) — employees, swap_config, and the dev auth user.
--
-- This lands the minimum data needed for the UI (CI Pairings, Stock Alerts,
-- etc.) to work against a fresh cloud project. It is safe to re-run; every
-- insert is guarded with ON CONFLICT DO NOTHING and the auth.users block
-- checks for an existing row first.
-- =============================================================================

-- ─── EMPLOYEES ──────────────────────────────────────────────────────────────

insert into employees (id, name, email, role, group_name, department, avatar_url, skills, employment_status) values
  ('trav-01', 'DELOIS',        'delois@shiftmx.dev',       'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=dels',   '{X-Ray}', 'CONTRACT'),
  ('trav-02', 'JOHN A.',       'john.a@shiftmx.dev',       'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=jona',   '{X-Ray}', 'CONTRACT'),
  ('trav-03', 'KRISST',        'krisst@shiftmx.dev',       'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=kris',   '{X-Ray}', 'CONTRACT'),
  ('trav-04', 'KEREN',         'keren@shiftmx.dev',        'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=keren',  '{X-Ray}', 'CONTRACT'),
  ('trav-05', 'ARTUR',         'artur@shiftmx.dev',        'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=artur',  '{X-Ray}', 'CONTRACT'),
  ('trav-06', 'MATT',          'matt@shiftmx.dev',         'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=matt',   '{X-Ray}', 'CONTRACT'),
  ('trav-07', 'MICHAEL',       'michael@shiftmx.dev',      'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=mike',   '{X-Ray}', 'CONTRACT'),
  ('staff-01', 'BARELA',       'barela@shiftmx.dev',       'EMPLOYEE', 'STAFF',     'Radiology', 'https://i.pravatar.cc/150?u=bar',    '{X-Ray}', 'FT'),
  ('staff-02', 'BARILI',       'barili@shiftmx.dev',       'EMPLOYEE', 'STAFF',     'Radiology', 'https://i.pravatar.cc/150?u=bari',   '{X-Ray}', 'FT'),
  ('staff-03', 'BELTRAN',      'beltran@shiftmx.dev',      'EMPLOYEE', 'STAFF',     'Radiology', 'https://i.pravatar.cc/150?u=bel',    '{X-Ray}', 'FT'),
  ('staff-04', 'CARDENAS',     'cardenas@shiftmx.dev',     'EMPLOYEE', 'STAFF',     'Radiology', 'https://i.pravatar.cc/150?u=card',   '{X-Ray}', 'FT'),
  ('lead-01',  'ESTRADA',      'estrada@shiftmx.dev',      'LEAD',     'LEAD',      'Radiology', 'https://i.pravatar.cc/150?u=est',    '{Management,X-Ray}', 'FT'),
  ('lead-02',  'SEPULVEDA',    'sepulveda@shiftmx.dev',    'LEAD',     'LEAD',      'Radiology', 'https://i.pravatar.cc/150?u=sep',    '{Management,X-Ray}', 'FT'),
  ('mgr-01',   'THOMPSON',     'thompson@shiftmx.dev',     'MANAGER',  'MANAGEMENT','Radiology', 'https://i.pravatar.cc/150?u=thomp',  '{Management,Administration}', 'FT'),
  ('ci-01',    'SALAZAR',      'salazar@shiftmx.dev',      'CI',       'CI',        'Radiology', 'https://i.pravatar.cc/150?u=sal',    '{X-Ray}', 'FT'),
  ('ci-02',    'CHAVEZ',       'chavez@shiftmx.dev',       'CI',       'CI',        'Radiology', 'https://i.pravatar.cc/150?u=cha',    '{X-Ray}', 'FT'),
  ('eve-01',   'BUCKELHEIDE',  'buckelheide@shiftmx.dev',  'EMPLOYEE', 'EVENING',   'Radiology', 'https://i.pravatar.cc/150?u=buck',   '{X-Ray}', 'FT'),
  ('night-01', 'LEAL',         'leal@shiftmx.dev',         'EMPLOYEE', 'NIGHTS',    'Radiology', 'https://i.pravatar.cc/150?u=leal',   '{X-Ray}', 'FT'),
  ('night-02', 'RICKS',        'ricks@shiftmx.dev',        'EMPLOYEE', 'NIGHTS',    'Radiology', 'https://i.pravatar.cc/150?u=rick',   '{X-Ray}', 'FT'),
  ('pd-01',    'JANG',         'jang@shiftmx.dev',         'PER_DIEM', 'PER DIEM',  'Radiology', 'https://i.pravatar.cc/150?u=jang',   '{X-Ray}', 'PT'),
  ('pd-02',    'SPECKERT',     'speckert@shiftmx.dev',     'PER_DIEM', 'PER DIEM',  'Radiology', 'https://i.pravatar.cc/150?u=spec',   '{X-Ray}', 'PT')
on conflict (id) do nothing;

insert into employees (id, name, email, role, group_name, department, skills, employment_status)
values ('unassigned', 'UNASSIGNED', 'unassigned@shiftmx.dev', 'EMPLOYEE', 'SYSTEM', 'Radiology', '{}', 'FT')
on conflict (id) do nothing;

-- ─── SWAP CONFIG ────────────────────────────────────────────────────────────

insert into swap_config (department, min_lead_time_hours, allow_holiday_swaps, allow_cross_group_swaps, non_tradable_locations)
values ('Radiology', 24, false, true, '{On-Call}')
on conflict do nothing;

-- ─── DEV AUTH USER (THOMPSON / mgr-01) ──────────────────────────────────────
-- Creates a confirmed email+password user in auth.users so dev-bypass can
-- sign in via supabase.auth.signInWithPassword. Password: 'devpass123!'.
-- Safe to re-run: the INSERT is a no-op if the email already exists.

do $$
declare
  _uid uuid;
begin
  -- Ensure pgcrypto is available for crypt() / gen_salt().
  create extension if not exists pgcrypto;

  select id into _uid from auth.users where email = 'thompson@shiftmx.dev';

  if _uid is null then
    _uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email,
      encrypted_password, email_confirmed_at,
      created_at, updated_at,
      raw_app_meta_data, raw_user_meta_data,
      is_super_admin, confirmation_token, email_change,
      email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', _uid, 'authenticated', 'authenticated',
      'thompson@shiftmx.dev',
      crypt('devpass123!', gen_salt('bf')), now(),
      now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
      false, '', '', '', ''
    );
  end if;

  -- Link the seeded employee row to this auth user so RLS (which maps
  -- auth.uid() → employees.auth_user_id) works.
  update employees
     set auth_user_id = _uid
   where id = 'mgr-01'
     and (auth_user_id is null or auth_user_id <> _uid);
end $$;
