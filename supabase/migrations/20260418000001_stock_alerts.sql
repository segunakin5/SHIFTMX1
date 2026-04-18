-- =============================================================================
-- ShiftMX Stock Alerts
-- Lightweight supply heads-up feed. NOT a full inventory tracker.
-- Any employee in a department can post; managers + opt-in members get notified
-- (notification fanout is handled client-side, not by DB triggers).
--
-- Design notes:
--   • Free-text item_name — different depts / suppliers use different names.
--   • Three-state lifecycle: OPEN -> ACKNOWLEDGED -> RESOLVED.
--   • Department-scoped RLS. Dept members read + write; poster or any
--     manager/lead in the dept can ack/resolve.
--   • Future Central Supply integration lands as an INSERT path via a service
--     role — the schema intentionally does not care who creates the row.
-- =============================================================================

create type stock_alert_severity as enum ('LOW', 'CRITICAL', 'OUT');
create type stock_alert_status   as enum ('OPEN', 'ACKNOWLEDGED', 'RESOLVED');

create table stock_alerts (
  id                 uuid primary key default gen_random_uuid(),
  org_id             text,
  department         text not null,

  item_name          text not null,
  severity           stock_alert_severity not null,
  modality           modality,
  location           text,
  notes              text,

  status             stock_alert_status not null default 'OPEN',

  posted_by          text not null references employees(id) on delete set null,
  posted_at          timestamptz not null default now(),

  acknowledged_by    text references employees(id) on delete set null,
  acknowledged_at    timestamptz,

  resolved_by        text references employees(id) on delete set null,
  resolved_at        timestamptz,
  resolution_note    text,

  -- Shape invariants: status/timestamp consistency
  constraint stock_alerts_ack_fields
    check (
      (status = 'OPEN'         and acknowledged_at is null and resolved_at is null)
      or (status = 'ACKNOWLEDGED' and acknowledged_at is not null and resolved_at is null)
      or (status = 'RESOLVED'     and resolved_at is not null)
    )
);

create index idx_stock_alerts_dept      on stock_alerts(department);
create index idx_stock_alerts_status    on stock_alerts(status);
create index idx_stock_alerts_posted_at on stock_alerts(posted_at desc);
create index idx_stock_alerts_modality  on stock_alerts(modality);

-- ─── auto-touch timestamps on state change ────────────────────────────────

create or replace function public.stock_alerts_touch_status()
returns trigger
language plpgsql
as $$
begin
  -- Only act when status actually changes.
  if (tg_op = 'UPDATE' and new.status is distinct from old.status) then
    if new.status = 'ACKNOWLEDGED' and new.acknowledged_at is null then
      new.acknowledged_at := now();
    end if;
    if new.status = 'RESOLVED' and new.resolved_at is null then
      new.resolved_at := now();
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_stock_alerts_touch_status
  before update on stock_alerts
  for each row execute function public.stock_alerts_touch_status();

-- ─── RLS ──────────────────────────────────────────────────────────────────

alter table stock_alerts enable row level security;

-- Read: anyone authenticated who shares the department with the alert.
-- Managers/leads still see only their dept's alerts (we don't grant a
-- cross-department view — that's an org-admin concern for a later phase).
create policy "stock_alerts_select"
  on stock_alerts for select
  to authenticated
  using (department = public.current_department());

-- Insert: any dept member can post an alert, and only for their own dept
-- and as themselves. Prevents cross-dept spam and impersonation.
create policy "stock_alerts_insert"
  on stock_alerts for insert
  to authenticated
  with check (
    department = public.current_department()
    and posted_by = public.current_employee_id()
  );

-- Update: poster OR any manager/lead in the same department.
-- Ack/resolve are UPDATEs; the trigger above auto-stamps the timestamps.
create policy "stock_alerts_update"
  on stock_alerts for update
  to authenticated
  using (
    department = public.current_department()
    and (
      posted_by = public.current_employee_id()
      or public.is_manager_or_lead()
    )
  )
  with check (
    department = public.current_department()
  );

-- Delete: managers/leads only. Stock alerts are an audit trail of what was
-- flagged and when; staff can't delete them, only resolve them.
create policy "stock_alerts_delete"
  on stock_alerts for delete
  to authenticated
  using (
    department = public.current_department()
    and public.is_manager_or_lead()
  );
