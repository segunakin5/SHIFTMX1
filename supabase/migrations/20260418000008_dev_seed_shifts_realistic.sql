-- =============================================================================
-- Regenerate dev shifts so every employee gets 2 random days off instead of
-- the original Sat+Sun-off pattern. Radiology is 24/7 — weekends matter.
-- Idempotent: deletes existing seeded shift rows and re-inserts a fresh set.
-- =============================================================================

do $$
declare
  _org_id uuid;
begin
  select id into _org_id from organizations where slug = 'radiology-dev';

  -- Wipe only rows we previously seeded (id pattern 's-YYYY-MM-DD-<emp>') so
  -- any manually created shifts are preserved.
  delete from shifts where id like 's-2026-%';
end $$;

do $$
declare
  emp record;
  emp_idx integer := 0;
  shift_times text[] := array['7:30-4P', '8:30-5P', '9-5:30P', '10-6:30P', '3-11:30P', '4P-12:30A', '11-7:30A'];
  codes text[] := array['VSC', 'MPC', 'DTN/VMC', 'ELM/MJ', 'DTN'];
  start_date date := '2026-05-17';  -- Sunday so the week aligns with Sun-Sat view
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
  _org_id uuid;
begin
  select id into _org_id from organizations where slug = 'radiology-dev';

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
      -- Every employee gets 2 random days off — weekends are real workdays.
      d1 := floor(random() * 7)::int;
      d2 := floor(random() * 7)::int;
      while d2 = d1 loop
        d2 := floor(random() * 7)::int;
      end loop;
      days_off := array[d1, d2];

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
            sstatus := 'VAC'; stype := 'Special';
          elsif not is_lead and rand_val < 0.07 then
            sstatus := 'SL'; stype := 'Special';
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

        insert into shifts (id, employee_id, date, display_time, code, type, status, location, availability_status, org_id)
        values (shift_id, emp.id, current_date_, disp_time, shift_code, stype, sstatus, 'Main Hospital', 'NONE', _org_id);
      end loop;
    end loop;
    emp_idx := emp_idx + 1;
  end loop;
end $$;

-- Refresh a handful of unassigned / open shifts so Sun-Sat all have coverage gaps.
insert into shifts (id, employee_id, date, display_time, code, type, location, availability_status, org_id)
select 's-' || to_char(d, 'YYYY-MM-DD') || '-free-1', 'unassigned', d,
       (array['7:30-4P','3-11:30P','11-7:30A','8:30-5P','9-5:30P','10-6:30P','4P-12:30A'])[extract(dow from d)::int + 1],
       (array['VSC','MPC','DTN','ELM/MJ','DTN/VMC','VSC','MPC'])[extract(dow from d)::int + 1],
       'Day', 'Main Hospital', 'OPEN',
       (select id from organizations where slug = 'radiology-dev')
from generate_series('2026-05-17'::date, '2026-05-23'::date, '1 day'::interval) as d
on conflict (id) do nothing;
