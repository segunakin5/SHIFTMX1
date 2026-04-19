-- ─── TIME LOG (exception & post-hoc time corrections) ──────────────────────
-- Complements UKG/Kronos. Captures missed lunches, skipped breaks, and
-- forgotten punches that were previously tracked on paper. Supervisors
-- acknowledge, then batch-export to timekeeping.

create table time_log_entries (
  id                uuid primary key default gen_random_uuid(),
  employee_id       text not null references employees(id) on delete cascade,
  shift_id          text references shifts(id) on delete set null,
  date              date not null,
  kind              text not null check (kind in (
                      'MISSED_LUNCH', 'MISSED_BREAK',
                      'MISSED_PUNCH_IN', 'MISSED_PUNCH_OUT',
                      'TIME_CORRECTION'
                    )),
  actual_time       time,
  reason            text not null,
  notes             text,
  status            text not null default 'PENDING'
                      check (status in ('PENDING', 'ACKNOWLEDGED', 'EXPORTED')),
  acknowledged_by   text references employees(id) on delete set null,
  acknowledged_at   timestamptz,
  exported_at       timestamptz,
  org_id            text,
  created_at        timestamptz not null default now(),
  created_by        text not null references employees(id) on delete cascade
);

create index idx_timelog_employee on time_log_entries(employee_id);
create index idx_timelog_date     on time_log_entries(date);
create index idx_timelog_status   on time_log_entries(status);

alter table time_log_entries enable row level security;

-- Employees can see their own entries; supervisors (MANAGER/LEAD) see all
-- within their org_id scope. Staff can create for themselves. Supervisors
-- can update status/ack fields.
create policy timelog_select on time_log_entries for select
  using (
    exists (
      select 1 from employees e
      where e.auth_user_id = auth.uid()
        and (
          e.id = time_log_entries.employee_id
          or e.id = time_log_entries.created_by
          or (
            e.role in ('MANAGER','LEAD')
            and (e.org_id is null or e.org_id::text = time_log_entries.org_id)
          )
        )
    )
  );

create policy timelog_insert on time_log_entries for insert
  with check (
    exists (
      select 1 from employees e
      where e.auth_user_id = auth.uid()
        and e.id = time_log_entries.created_by
        and (
          e.id = time_log_entries.employee_id
          or e.role in ('MANAGER','LEAD')
        )
    )
  );

create policy timelog_update on time_log_entries for update
  using (
    exists (
      select 1 from employees e
      where e.auth_user_id = auth.uid()
        and e.role in ('MANAGER','LEAD')
    )
  );
