-- =============================================================================
-- ShiftMX â€” Multi-Tenancy & Billing Schema
-- =============================================================================
-- Adds organizations table, links all existing tables to org_id,
-- adds billing/subscription tracking, and updates RLS for tenant isolation.
-- =============================================================================

-- â”€â”€â”€ PLAN TIERS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

create type plan_tier as enum ('starter', 'professional', 'enterprise');
create type subscription_status as enum (
  'trialing', 'active', 'past_due', 'canceled', 'unpaid'
);

-- Enable pgcrypto for gen_random_bytes (used in invitation tokens)
create extension if not exists pgcrypto with schema extensions;

create table organizations (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  slug            text not null unique,
  plan            plan_tier not null default 'starter',
  max_members     integer not null default 15,    -- Starter limit
  owner_id        text,                           -- employee.id of the creator
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index idx_organizations_slug on organizations(slug);
create index idx_organizations_owner on organizations(owner_id);

create trigger set_organizations_updated_at
  before update on organizations
  for each row execute function update_updated_at_column();

-- â”€â”€â”€ SUBSCRIPTIONS (Stripe-linked) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

create table subscriptions (
  id                    uuid primary key default gen_random_uuid(),
  org_id                uuid not null references organizations(id) on delete cascade unique,
  stripe_customer_id    text unique,
  stripe_subscription_id text unique,
  status                subscription_status not null default 'trialing',
  plan                  plan_tier not null default 'starter',
  current_period_start  timestamptz,
  current_period_end    timestamptz,
  cancel_at             timestamptz,
  trial_end             timestamptz,
  seats                 integer not null default 1,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index idx_subscriptions_org on subscriptions(org_id);
create index idx_subscriptions_stripe_customer on subscriptions(stripe_customer_id);
create index idx_subscriptions_stripe_sub on subscriptions(stripe_subscription_id);

create trigger set_subscriptions_updated_at
  before update on subscriptions
  for each row execute function update_updated_at_column();

-- â”€â”€â”€ ORG INVITATIONS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

create type invite_status as enum ('pending', 'accepted', 'expired', 'revoked');

create table org_invitations (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references organizations(id) on delete cascade,
  email           text not null,
  role            employee_role not null default 'EMPLOYEE',
  invited_by      text not null,  -- employee.id
  status          invite_status not null default 'pending',
  token           text not null unique default encode(extensions.gen_random_bytes(32), 'hex'),
  expires_at      timestamptz not null default (now() + interval '7 days'),
  created_at      timestamptz not null default now()
);

create index idx_invitations_org on org_invitations(org_id);
create index idx_invitations_email on org_invitations(email);
create index idx_invitations_token on org_invitations(token);

-- â”€â”€â”€ ADD org_id TO ALL EXISTING TABLES â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

alter table employees    add column org_id uuid references organizations(id) on delete cascade;
alter table shifts       add column org_id uuid references organizations(id) on delete cascade;
alter table trade_requests add column org_id uuid references organizations(id) on delete cascade;
alter table time_off_requests add column org_id uuid references organizations(id) on delete cascade;
alter table notifications add column org_id uuid references organizations(id) on delete cascade;
alter table swap_config  add column org_id uuid references organizations(id) on delete cascade;

create index idx_employees_org on employees(org_id);
create index idx_shifts_org on shifts(org_id);
create index idx_trades_org on trade_requests(org_id);
create index idx_time_off_org on time_off_requests(org_id);
create index idx_notifications_org on notifications(org_id);
create index idx_swap_config_org on swap_config(org_id);

-- â”€â”€â”€ HELPER: Get current user's org_id â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

create or replace function public.current_org_id()
returns uuid
language sql
stable
security definer
as $$
  select org_id from public.employees
  where auth_user_id = auth.uid()
  limit 1;
$$;

-- â”€â”€â”€ UPDATE RLS POLICIES (add org scoping) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

-- Drop old department-only policies and recreate with org scoping.
-- We keep department scoping within an org for managers/leads.

-- EMPLOYEES
drop policy if exists "employees_select_department" on employees;
drop policy if exists "employees_update_self" on employees;
drop policy if exists "employees_update_manager" on employees;
drop policy if exists "employees_insert_manager" on employees;

create policy "employees_select_org"
  on employees for select to authenticated
  using (org_id = public.current_org_id());

create policy "employees_update_self"
  on employees for update to authenticated
  using (auth_user_id = auth.uid())
  with check (auth_user_id = auth.uid());

create policy "employees_update_manager"
  on employees for update to authenticated
  using (
    public.is_manager_or_lead()
    and org_id = public.current_org_id()
    and department = public.current_department()
  );

create policy "employees_insert_manager"
  on employees for insert to authenticated
  with check (
    public.is_manager_or_lead()
    and org_id = public.current_org_id()
  );

-- SHIFTS
drop policy if exists "shifts_select_department" on shifts;
drop policy if exists "shifts_update_own" on shifts;
drop policy if exists "shifts_update_manager" on shifts;
drop policy if exists "shifts_insert_manager" on shifts;

create policy "shifts_select_org"
  on shifts for select to authenticated
  using (org_id = public.current_org_id());

create policy "shifts_update_own"
  on shifts for update to authenticated
  using (
    org_id = public.current_org_id()
    and employee_id = public.current_employee_id()
  )
  with check (org_id = public.current_org_id());

create policy "shifts_update_manager"
  on shifts for update to authenticated
  using (
    public.is_manager_or_lead()
    and org_id = public.current_org_id()
  );

create policy "shifts_insert_manager"
  on shifts for insert to authenticated
  with check (
    public.is_manager_or_lead()
    and org_id = public.current_org_id()
  );

-- TRADE REQUESTS
drop policy if exists "trades_select" on trade_requests;
drop policy if exists "trades_insert" on trade_requests;
drop policy if exists "trades_update" on trade_requests;

create policy "trades_select_org"
  on trade_requests for select to authenticated
  using (org_id = public.current_org_id());

create policy "trades_insert_org"
  on trade_requests for insert to authenticated
  with check (
    org_id = public.current_org_id()
    and initiator_id = public.current_employee_id()
  );

create policy "trades_update_org"
  on trade_requests for update to authenticated
  using (
    org_id = public.current_org_id()
    and (
      target_employee_id = public.current_employee_id()
      or public.is_manager_or_lead()
    )
  );

-- TIME OFF REQUESTS
drop policy if exists "time_off_select" on time_off_requests;
drop policy if exists "time_off_insert" on time_off_requests;
drop policy if exists "time_off_update" on time_off_requests;

create policy "time_off_select_org"
  on time_off_requests for select to authenticated
  using (org_id = public.current_org_id());

create policy "time_off_insert_org"
  on time_off_requests for insert to authenticated
  with check (
    org_id = public.current_org_id()
    and employee_id = public.current_employee_id()
  );

create policy "time_off_update_org"
  on time_off_requests for update to authenticated
  using (
    org_id = public.current_org_id()
    and (
      employee_id = public.current_employee_id()
      or public.is_manager_or_lead()
    )
  );

-- NOTIFICATIONS
drop policy if exists "notifications_select_own" on notifications;
drop policy if exists "notifications_insert" on notifications;
drop policy if exists "notifications_update_own" on notifications;

create policy "notifications_select_org"
  on notifications for select to authenticated
  using (
    org_id = public.current_org_id()
    and recipient_id = public.current_employee_id()
  );

create policy "notifications_insert_org"
  on notifications for insert to authenticated
  with check (org_id = public.current_org_id());

create policy "notifications_update_org"
  on notifications for update to authenticated
  using (
    org_id = public.current_org_id()
    and recipient_id = public.current_employee_id()
  );

-- SWAP CONFIG
drop policy if exists "swap_config_select" on swap_config;
drop policy if exists "swap_config_upsert" on swap_config;

create policy "swap_config_select_org"
  on swap_config for select to authenticated
  using (org_id = public.current_org_id());

create policy "swap_config_upsert_org"
  on swap_config for all to authenticated
  using (
    public.is_manager_or_lead()
    and org_id = public.current_org_id()
  )
  with check (
    public.is_manager_or_lead()
    and org_id = public.current_org_id()
  );

-- ORGANIZATIONS â€” users can see their own org
alter table organizations enable row level security;

create policy "org_select_own"
  on organizations for select to authenticated
  using (id = public.current_org_id());

create policy "org_update_owner"
  on organizations for update to authenticated
  using (
    id = public.current_org_id()
    and owner_id = public.current_employee_id()
  );

-- ORG INVITATIONS
alter table org_invitations enable row level security;

create policy "invitations_select_org"
  on org_invitations for select to authenticated
  using (org_id = public.current_org_id());

create policy "invitations_insert_manager"
  on org_invitations for insert to authenticated
  with check (
    org_id = public.current_org_id()
    and public.is_manager_or_lead()
  );

create policy "invitations_update_manager"
  on org_invitations for update to authenticated
  using (
    org_id = public.current_org_id()
    and public.is_manager_or_lead()
  );

-- SUBSCRIPTIONS â€” only org owner can view
alter table subscriptions enable row level security;

create policy "subscriptions_select_org"
  on subscriptions for select to authenticated
  using (org_id = public.current_org_id());

-- â”€â”€â”€ PLAN LIMITS FUNCTION â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

create or replace function public.check_member_limit()
returns trigger
language plpgsql
security definer
as $$
declare
  org_max integer;
  current_count integer;
begin
  select max_members into org_max
    from organizations where id = new.org_id;

  select count(*) into current_count
    from employees where org_id = new.org_id;

  if current_count >= org_max then
    raise exception 'Organization has reached its member limit (% members)', org_max;
  end if;

  return new;
end;
$$;

create trigger enforce_member_limit
  before insert on employees
  for each row execute function public.check_member_limit();
