-- =============================================================================
-- ShiftMX â€” Governance & Auto-Approval Expansion
-- =============================================================================
-- Expands swap_config into a full governance engine:
--   â€¢ Trade approval mode (manual / auto / hybrid)
--   â€¢ Time-off approval mode (manager_only / lead_or_manager)
--   â€¢ Pay-period enforcement (trades within same pay period only)
--   â€¢ Holiday shift signup policy
--   â€¢ Rest & overtime guardrails
--   â€¢ Manual override audit trail
-- =============================================================================

-- â”€â”€â”€ New ENUM types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

create type trade_approval_mode as enum ('manual', 'auto', 'hybrid');
-- manual:  all trades require manager/lead approval
-- auto:    SAFE trades auto-approve, BLOCKED auto-deny, WARNING â†’ manual
-- hybrid:  SAFE trades auto-approve, everything else â†’ manual

create type rto_approval_mode as enum ('manager_only', 'lead_or_manager');

create type pay_period_type as enum ('weekly', 'biweekly', 'semimonthly', 'monthly');

-- â”€â”€â”€ Expand swap_config with governance columns â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

alter table swap_config
  add column trade_approval_mode    trade_approval_mode not null default 'manual',
  add column rto_approval_mode      rto_approval_mode   not null default 'manager_only',
  add column pay_period_type        pay_period_type     not null default 'biweekly',
  add column pay_period_anchor      date                not null default '2026-01-05',
  add column allow_same_day_trades  boolean             not null default false,
  add column max_trades_per_period  integer             not null default 0,
  add column min_rest_hours         integer             not null default 8,
  add column max_hours_per_day      integer             not null default 16,
  add column holiday_signup_enabled boolean             not null default false,
  add column holiday_signup_deadline_hours integer       not null default 72,
  add column blackout_dates         date[]              not null default '{}';

-- max_trades_per_period = 0 means unlimited

-- â”€â”€â”€ Trade overrides (audit trail for manual overrides) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

create table trade_overrides (
  id              uuid primary key default gen_random_uuid(),
  trade_id        uuid not null references trade_requests(id) on delete cascade,
  overridden_by   text not null references employees(id) on delete cascade,
  original_status text not null,
  new_status      text not null,
  reason          text not null default '',
  org_id          uuid references organizations(id) on delete cascade,
  created_at      timestamptz not null default now()
);

create index idx_trade_overrides_trade on trade_overrides(trade_id);
create index idx_trade_overrides_org on trade_overrides(org_id);

-- RLS for trade_overrides
alter table trade_overrides enable row level security;

create policy "trade_overrides_select_org"
  on trade_overrides for select to authenticated
  using (org_id = current_org_id());

create policy "trade_overrides_insert_org"
  on trade_overrides for insert to authenticated
  with check (
    org_id = current_org_id()
    and exists (
      select 1 from employees
      where employees.id = trade_overrides.overridden_by
      and employees.auth_user_id = auth.uid()
      and employees.role in ('MANAGER', 'LEAD')
    )
  );

-- â”€â”€â”€ Holiday shift signups â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

create table holiday_signups (
  id              uuid primary key default gen_random_uuid(),
  shift_id        text not null references shifts(id) on delete cascade,
  employee_id     text not null references employees(id) on delete cascade,
  priority_rank   integer not null default 0,
  status          text not null default 'PENDING'
                  check (status in ('PENDING', 'ASSIGNED', 'PASSED')),
  org_id          uuid references organizations(id) on delete cascade,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  unique(shift_id, employee_id)
);

create index idx_holiday_signups_shift on holiday_signups(shift_id);
create index idx_holiday_signups_employee on holiday_signups(employee_id);
create index idx_holiday_signups_org on holiday_signups(org_id);

create trigger set_holiday_signups_updated_at
  before update on holiday_signups
  for each row execute function update_updated_at_column();

-- RLS for holiday_signups
alter table holiday_signups enable row level security;

create policy "holiday_signups_select_org"
  on holiday_signups for select to authenticated
  using (org_id = current_org_id());

create policy "holiday_signups_insert_org"
  on holiday_signups for insert to authenticated
  with check (
    org_id = current_org_id()
    and exists (
      select 1 from employees
      where employees.id = holiday_signups.employee_id
      and employees.auth_user_id = auth.uid()
    )
  );

create policy "holiday_signups_update_org"
  on holiday_signups for update to authenticated
  using (
    org_id = current_org_id()
    and (
      -- Own signup
      exists (
        select 1 from employees
        where employees.id = holiday_signups.employee_id
        and employees.auth_user_id = auth.uid()
      )
      or
      -- Manager can assign/pass
      exists (
        select 1 from employees
        where employees.auth_user_id = auth.uid()
        and employees.role in ('MANAGER', 'LEAD')
        and employees.org_id = holiday_signups.org_id
      )
    )
  );

-- â”€â”€â”€ Audit log (Enterprise feature) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

create table audit_log (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references organizations(id) on delete cascade,
  actor_id        text not null references employees(id) on delete cascade,
  action          text not null,
  entity_type     text not null,
  entity_id       text not null,
  details         jsonb not null default '{}',
  created_at      timestamptz not null default now()
);

create index idx_audit_log_org on audit_log(org_id);
create index idx_audit_log_actor on audit_log(actor_id);
create index idx_audit_log_entity on audit_log(entity_type, entity_id);
create index idx_audit_log_created on audit_log(created_at desc);

alter table audit_log enable row level security;

create policy "audit_log_select_org"
  on audit_log for select to authenticated
  using (org_id = current_org_id());

create policy "audit_log_insert_org"
  on audit_log for insert to authenticated
  with check (org_id = current_org_id());

-- â”€â”€â”€ Add auto-approved status to trade_status enum â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

alter type trade_status add value if not exists 'AUTO_APPROVED';
alter type trade_status add value if not exists 'AUTO_DENIED';

-- â”€â”€â”€ Helper: compute pay period boundaries â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

create or replace function pay_period_bounds(
  p_date      date,
  p_type      pay_period_type,
  p_anchor    date
) returns table(period_start date, period_end date) as $$
declare
  anchor_dow  int;
  diff_days   int;
  period_len  int;
  periods_elapsed int;
begin
  case p_type
    when 'weekly' then
      period_len := 7;
      diff_days := p_date - p_anchor;
      periods_elapsed := floor(diff_days::numeric / period_len);
      period_start := p_anchor + (periods_elapsed * period_len);
      period_end   := period_start + period_len - 1;
      return next;

    when 'biweekly' then
      period_len := 14;
      diff_days := p_date - p_anchor;
      periods_elapsed := floor(diff_days::numeric / period_len);
      period_start := p_anchor + (periods_elapsed * period_len);
      period_end   := period_start + period_len - 1;
      return next;

    when 'semimonthly' then
      -- 1stâ€“15th and 16thâ€“end of month
      if extract(day from p_date) <= 15 then
        period_start := date_trunc('month', p_date)::date;
        period_end   := (date_trunc('month', p_date) + interval '14 days')::date;
      else
        period_start := (date_trunc('month', p_date) + interval '15 days')::date;
        period_end   := (date_trunc('month', p_date) + interval '1 month' - interval '1 day')::date;
      end if;
      return next;

    when 'monthly' then
      period_start := date_trunc('month', p_date)::date;
      period_end   := (date_trunc('month', p_date) + interval '1 month' - interval '1 day')::date;
      return next;
  end case;
end;
$$ language plpgsql immutable;

