-- =============================================================================
-- ShiftMX Seed Data
-- =============================================================================
-- Populated from the original MOCK_EMPLOYEES and MOCK_SHIFTS in constants.ts.
-- Run via: npx supabase db reset (local) — this runs after migrations.
-- =============================================================================

-- ─── EMPLOYEES ──────────────────────────────────────────────────────────────

insert into employees (id, name, email, role, group_name, department, avatar_url, skills, employment_status) values
  -- TRAVELER Group
  ('trav-01', 'DELOIS',        'delois@shiftmx.dev',       'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=dels',   '{X-Ray}', 'CONTRACT'),
  ('trav-02', 'JOHN A.',       'john.a@shiftmx.dev',       'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=jona',   '{X-Ray}', 'CONTRACT'),
  ('trav-03', 'KRISST',        'krisst@shiftmx.dev',       'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=kris',   '{X-Ray}', 'CONTRACT'),
  ('trav-04', 'KEREN',         'keren@shiftmx.dev',        'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=keren',  '{X-Ray}', 'CONTRACT'),
  ('trav-05', 'ARTUR',         'artur@shiftmx.dev',        'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=artur',  '{X-Ray}', 'CONTRACT'),
  ('trav-06', 'MATT',          'matt@shiftmx.dev',         'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=matt',   '{X-Ray}', 'CONTRACT'),
  ('trav-07', 'MICHAEL',       'michael@shiftmx.dev',      'TRAVELER', 'TRAVELER',  'Radiology', 'https://i.pravatar.cc/150?u=mike',   '{X-Ray}', 'CONTRACT'),
  -- STAFF Group
  ('staff-01', 'BARELA',       'barela@shiftmx.dev',       'EMPLOYEE', 'STAFF',     'Radiology', 'https://i.pravatar.cc/150?u=bar',    '{X-Ray}', 'FT'),
  ('staff-02', 'BARILI',       'barili@shiftmx.dev',       'EMPLOYEE', 'STAFF',     'Radiology', 'https://i.pravatar.cc/150?u=bari',   '{X-Ray}', 'FT'),
  ('staff-03', 'BELTRAN',      'beltran@shiftmx.dev',      'EMPLOYEE', 'STAFF',     'Radiology', 'https://i.pravatar.cc/150?u=bel',    '{X-Ray}', 'FT'),
  ('staff-04', 'CARDENAS',     'cardenas@shiftmx.dev',     'EMPLOYEE', 'STAFF',     'Radiology', 'https://i.pravatar.cc/150?u=card',   '{X-Ray}', 'FT'),
  -- LEAD Group
  ('lead-01',  'ESTRADA',      'estrada@shiftmx.dev',      'LEAD',     'LEAD',      'Radiology', 'https://i.pravatar.cc/150?u=est',    '{Management,X-Ray}', 'FT'),
  ('lead-02',  'SEPULVEDA',    'sepulveda@shiftmx.dev',    'LEAD',     'LEAD',      'Radiology', 'https://i.pravatar.cc/150?u=sep',    '{Management,X-Ray}', 'FT'),
  -- MANAGER (Department Manager)
  ('mgr-01',   'THOMPSON',     'thompson@shiftmx.dev',     'MANAGER',  'MANAGEMENT','Radiology', 'https://i.pravatar.cc/150?u=thomp',  '{Management,Administration}', 'FT'),
  -- CI Group
  ('ci-01',    'SALAZAR',      'salazar@shiftmx.dev',      'CI',       'CI',        'Radiology', 'https://i.pravatar.cc/150?u=sal',    '{X-Ray}', 'FT'),
  ('ci-02',    'CHAVEZ',       'chavez@shiftmx.dev',       'CI',       'CI',        'Radiology', 'https://i.pravatar.cc/150?u=cha',    '{X-Ray}', 'FT'),
  -- EVENING
  ('eve-01',   'BUCKELHEIDE',  'buckelheide@shiftmx.dev',  'EMPLOYEE', 'EVENING',   'Radiology', 'https://i.pravatar.cc/150?u=buck',   '{X-Ray}', 'FT'),
  -- NIGHTS
  ('night-01', 'LEAL',         'leal@shiftmx.dev',         'EMPLOYEE', 'NIGHTS',    'Radiology', 'https://i.pravatar.cc/150?u=leal',   '{X-Ray}', 'FT'),
  ('night-02', 'RICKS',        'ricks@shiftmx.dev',        'EMPLOYEE', 'NIGHTS',    'Radiology', 'https://i.pravatar.cc/150?u=rick',   '{X-Ray}', 'FT'),
  -- PER DIEM
  ('pd-01',    'JANG',         'jang@shiftmx.dev',         'PER_DIEM', 'PER DIEM',  'Radiology', 'https://i.pravatar.cc/150?u=jang',   '{X-Ray}', 'PT'),
  ('pd-02',    'SPECKERT',     'speckert@shiftmx.dev',     'PER_DIEM', 'PER DIEM',  'Radiology', 'https://i.pravatar.cc/150?u=spec',   '{X-Ray}', 'PT');

-- We add a special 'unassigned' pseudo-employee for free/open shifts
insert into employees (id, name, email, role, group_name, department, skills, employment_status)
values ('unassigned', 'UNASSIGNED', 'unassigned@shiftmx.dev', 'EMPLOYEE', 'SYSTEM', 'Radiology', '{}', 'FT');

-- ─── SWAP CONFIG ────────────────────────────────────────────────────────────

insert into swap_config (department, min_lead_time_hours, allow_holiday_swaps, allow_cross_group_swaps, non_tradable_locations)
values ('Radiology', 24, false, true, '{On-Call}');

-- ─── SHIFTS ─────────────────────────────────────────────────────────────────
-- Generate 6 weeks of shifts starting 2024-05-19, matching the original manifest.
-- We use a PL/pgSQL block for procedural generation instead of 880+ INSERT lines.

do $$
declare
  emp record;
  emp_idx integer := 0;
  shift_times text[] := array['7:30-4P', '8:30-5P', '9-5:30P', '10-6:30P', '3-11:30P', '4P-12:30A', '11-7:30A'];
  codes text[] := array['VSC', 'MPC', 'DTN/VMC', 'ELM/MJ', 'DTN'];
  start_date date := '2024-05-19';
  current_date_ date;
  date_str text;
  shift_id text;
  week_num integer;
  day_num integer;
  day_offset integer;
  d1 integer;
  d2 integer;
  days_off integer[];
  rand_val float;
  is_lead boolean;
  disp_time text;
  shift_code text;
  stype shift_type;
  sstatus shift_status;
begin
  for emp in
    select id, role, group_name from employees
    where id != 'unassigned'
    order by
      case group_name
        when 'TRAVELER'  then 1
        when 'STAFF'     then 2
        when 'LEAD'      then 3
        when 'CI'        then 4
        when 'EVENING'   then 5
        when 'NIGHTS'    then 6
        when 'PER DIEM'  then 7
        else 8
      end, name
  loop
    for week_num in 0..5 loop
      -- Determine days off
      if emp.group_name in ('TRAVELER', 'NIGHTS', 'PER DIEM') then
        d1 := floor(random() * 7)::int;
        d2 := floor(random() * 7)::int;
        while d2 = d1 loop
          d2 := floor(random() * 7)::int;
        end loop;
        days_off := array[d1, d2];
      else
        days_off := array[0, 6]; -- Sun, Sat
      end if;

      for day_num in 0..6 loop
        day_offset := (week_num * 7) + day_num;
        current_date_ := start_date + day_offset;
        date_str := to_char(current_date_, 'YYYY-MM-DD');
        shift_id := 's-' || date_str || '-' || emp.id;
        is_lead := (emp.role = 'LEAD');

        stype := 'Day';
        sstatus := null;
        disp_time := null;
        shift_code := null;

        if day_num = any(days_off) then
          sstatus := 'OFF';
          stype := 'Special';
        else
          rand_val := random();

          if not is_lead and rand_val < 0.05 then
            sstatus := 'VAC';
            stype := 'Special';
          elsif not is_lead and rand_val < 0.07 then
            sstatus := 'SL';
            stype := 'Special';
          elsif day_num = 1 and week_num = 0 then
            sstatus := 'HOLIDAY';
            stype := 'Special';
          else
            disp_time := shift_times[(emp_idx % 7) + 1];
            shift_code := codes[(emp_idx % 5) + 1];

            if emp.role = 'CI' then
              stype := 'Special';
            elsif disp_time like '%3-%' or disp_time like '%4P%' then
              stype := 'Evening';
            elsif disp_time like '%11-%' then
              stype := 'Night';
            else
              stype := 'Day';
            end if;
          end if;
        end if;

        insert into shifts (id, employee_id, date, display_time, code, type, status, location, availability_status)
        values (shift_id, emp.id, current_date_, disp_time, shift_code, stype, sstatus, 'Main Hospital', 'NONE');
      end loop;
    end loop;

    emp_idx := emp_idx + 1;
  end loop;
end $$;

-- ─── SAMPLE FREE SHIFTS (unassigned) ────────────────────────────────────────

insert into shifts (id, employee_id, date, display_time, code, type, location, availability_status) values
  ('s-2024-05-20-free-1', 'unassigned', '2024-05-20', '7:30-4P',  'VSC', 'Day',     'Main Hospital', 'OPEN'),
  ('s-2024-05-21-free-1', 'unassigned', '2024-05-21', '3-11:30P', 'MPC', 'Evening', 'Main Hospital', 'OPEN'),
  ('s-2024-05-22-free-1', 'unassigned', '2024-05-22', '8:30-5P',  'DTN', 'Day',     'Main Hospital', 'OPEN'),
  ('s-2024-05-24-free-1', 'unassigned', '2024-05-24', '11-7:30A', 'VSC', 'Night',   'Main Hospital', 'OPEN'),
  ('s-2024-05-27-free-1', 'unassigned', '2024-05-27', '9-5:30P',  'MPC', 'Day',     'Main Hospital', 'OPEN');

-- ─── SAMPLE NOTIFICATIONS ───────────────────────────────────────────────────

insert into notifications (recipient_id, title, message, type, read) values
  ('lead-01', 'Trade Request', 'DELOIS has proposed a shift trade with BARELA for May 22.', 'TRADE_PROPOSAL', false),
  ('lead-01', 'Coverage Alert', 'Evening shift on May 25 is below minimum staffing.', 'MANAGER_ACTION', false),
  ('staff-01', 'Trade Approved', 'Your shift trade for May 23 has been approved by ESTRADA.', 'TRADE_UPDATE', true);
