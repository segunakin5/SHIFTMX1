-- =============================================================================
-- ShiftMX Initial Database Schema
-- =============================================================================
-- This migration creates all tables for the ShiftMX shift exchange platform.
-- Run via: npx supabase db push (cloud) or npx supabase start (local)
-- =============================================================================

-- ─── Enable required extensions ──────────────────────────────────────────────

create extension if not exists "uuid-ossp";

-- ─── Custom ENUM types ──────────────────────────────────────────────────────

create type employee_role as enum (
  'EMPLOYEE', 'MANAGER', 'LEAD', 'CI', 'TRAVELER', 'PER_DIEM'
);

create type employment_status as enum ('FT', 'PT', 'CONTRACT');

create type shift_type as enum ('Morning', 'Day', 'Evening', 'Night', 'Special');

create type shift_status as enum (
  'HOLIDAY', 'OFF', 'VAC', 'SL', 'LOA', 'ORIENTATION', 'CONTRACT_END'
);

create type availability_status as enum ('OPEN', 'BUSY', 'NONE');

create type trade_status as enum (
  'PROPOSED', 'ACCEPTED_BY_B', 'REJECTED_BY_B',
  'APPROVED_BY_MANAGER', 'REJECTED_BY_MANAGER'
);

create type time_off_type as enum (
  'VACATION', 'FMLA', 'PTO', 'UTO', 'SL', 'JURY_DUTY', 'BEREAVEMENT'
);

create type request_status as enum ('PENDING', 'APPROVED', 'DENIED');

create type notification_type as enum (
  'TRADE_PROPOSAL', 'TRADE_UPDATE', 'MANAGER_ACTION', 'RTO_UPDATE', 'SHIFT_CLAIM'
);

-- ─── EMPLOYEES ──────────────────────────────────────────────────────────────

create table employees (
  id              text primary key,
  auth_user_id    uuid references auth.users(id) on delete set null unique,
  name            text not null,
  email           text not null unique,
  role            employee_role not null default 'EMPLOYEE',
  group_name      text not null,
  department      text not null,
  avatar_url      text,
  skills          text[] not null default '{}',
  employment_status employment_status not null default 'FT',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index idx_employees_department on employees(department);
create index idx_employees_group on employees(group_name);
create index idx_employees_auth_user on employees(auth_user_id);

-- ─── SHIFTS ─────────────────────────────────────────────────────────────────

create table shifts (
  id                  text primary key,
  employee_id         text not null references employees(id) on delete cascade,
  date                date not null,
  start_time          time,
  end_time            time,
  display_time        text,
  code                text,
  type                shift_type not null default 'Day',
  status              shift_status,
  location            text not null default 'Main Hospital',
  notes               text,
  availability_status availability_status not null default 'NONE',
  claimed_by          text references employees(id) on delete set null,
  -- Interop columns for external scheduling system imports
  source_system       text default 'manual',
  external_id         text,
  department          text,
  pay_code            text,
  duration_hours      numeric(4,2),
  imported_at         timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index idx_shifts_employee on shifts(employee_id);
create index idx_shifts_date on shifts(date);
create index idx_shifts_employee_date on shifts(employee_id, date);
-- Dedup index: prevents same shift from being imported twice from same source
create unique index idx_shifts_external
  on shifts(source_system, external_id)
  where external_id is not null;

-- ─── TRADE REQUESTS ─────────────────────────────────────────────────────────

create table trade_requests (
  id                  uuid primary key default uuid_generate_v4(),
  initiator_id        text not null references employees(id) on delete cascade,
  target_shift_id     text not null references shifts(id) on delete cascade,
  initiator_shift_id  text not null references shifts(id) on delete cascade,
  target_employee_id  text not null references employees(id) on delete cascade,
  status              trade_status not null default 'PROPOSED',
  ai_analysis         text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index idx_trades_initiator on trade_requests(initiator_id);
create index idx_trades_target on trade_requests(target_employee_id);
create index idx_trades_status on trade_requests(status);

-- ─── TIME OFF REQUESTS ──────────────────────────────────────────────────────

create table time_off_requests (
  id              uuid primary key default uuid_generate_v4(),
  employee_id     text not null references employees(id) on delete cascade,
  type            time_off_type not null,
  start_date      date not null,
  end_date        date not null,
  reason          text not null default '',
  status          request_status not null default 'PENDING',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  constraint valid_date_range check (end_date >= start_date)
);

create index idx_time_off_employee on time_off_requests(employee_id);
create index idx_time_off_dates on time_off_requests(start_date, end_date);

-- ─── NOTIFICATIONS ──────────────────────────────────────────────────────────

create table notifications (
  id              uuid primary key default uuid_generate_v4(),
  recipient_id    text not null references employees(id) on delete cascade,
  message         text not null,
  title           text not null,
  type            notification_type not null,
  trade_id        uuid references trade_requests(id) on delete set null,
  read            boolean not null default false,
  created_at      timestamptz not null default now()
);

create index idx_notifications_recipient on notifications(recipient_id);
create index idx_notifications_unread on notifications(recipient_id) where read = false;

-- ─── SWAP CONFIG (per department) ───────────────────────────────────────────

create table swap_config (
  id                      uuid primary key default uuid_generate_v4(),
  department              text not null unique,
  min_lead_time_hours     integer not null default 24,
  allow_holiday_swaps     boolean not null default false,
  allow_cross_group_swaps boolean not null default true,
  non_tradable_locations  text[] not null default '{On-Call}',
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

-- ─── UPDATED_AT TRIGGER ─────────────────────────────────────────────────────

create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_employees_updated_at
  before update on employees
  for each row execute function update_updated_at_column();

create trigger set_shifts_updated_at
  before update on shifts
  for each row execute function update_updated_at_column();

create trigger set_trade_requests_updated_at
  before update on trade_requests
  for each row execute function update_updated_at_column();

create trigger set_time_off_requests_updated_at
  before update on time_off_requests
  for each row execute function update_updated_at_column();

create trigger set_swap_config_updated_at
  before update on swap_config
  for each row execute function update_updated_at_column();
