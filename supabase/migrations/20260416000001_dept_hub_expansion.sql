-- =============================================================================
-- ShiftMX Department Hub Expansion
-- Adds: modalities/RBAC, equipment, meetings, lunches, school relations,
--        expanded PickX (callouts, on-call), deadline-based notifications
-- =============================================================================

-- ─── New ENUM types ──────────────────────────────────────────────────────────

create type modality as enum (
  'XRAY', 'CT', 'MRI', 'ULTRASOUND', 'NUC_MED', 'CATH_LAB', 'IR',
  'MAMMOGRAPHY', 'DEXA', 'FLUORO', 'GENERAL', 'TRANSPORTER'
);

create type equipment_status as enum (
  'OPERATIONAL', 'DOWN', 'PARTIAL', 'MAINTENANCE', 'DECOMMISSIONED'
);

create type service_request_status as enum (
  'OPEN', 'IN_PROGRESS', 'WAITING_PARTS', 'RESOLVED', 'ESCALATED'
);

create type service_request_priority as enum (
  'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'
);

create type callout_type as enum (
  'CALLOUT', 'LATE_ARRIVAL', 'SICK_CALL', 'NO_SHOW', 'LEFT_EARLY'
);

create type oncall_status as enum (
  'STANDBY', 'ACTIVATED', 'RELEASED'
);

create type meeting_type as enum (
  'DEPARTMENT', 'MODALITY', 'LEADERSHIP', 'UNION', 'SAFETY',
  'QA', 'EDUCATION', 'HUDDLE', 'OTHER'
);

create type deadline_category as enum (
  'CE_CREDITS', 'RADIATION_BADGE', 'CPR_BLS', 'LICENSE',
  'EDUCATION_MODULE', 'COMPETENCY', 'HEALTH_SCREENING',
  'TB_TEST', 'FIT_TEST', 'OTHER'
);

create type deadline_status as enum (
  'UPCOMING', 'DUE_SOON', 'OVERDUE', 'COMPLETED', 'WAIVED'
);

create type student_status as enum (
  'ACTIVE', 'COMPLETED', 'WITHDRAWN', 'ON_HOLD'
);

create type competency_status as enum (
  'NOT_STARTED', 'IN_PROGRESS', 'PENDING_SIGNOFF', 'SIGNED_OFF'
);

-- ─── Modality assignments (many-to-many: employee ↔ modality) ────────────────

create table employee_modalities (
  id          uuid primary key default gen_random_uuid(),
  employee_id text not null references employees(id) on delete cascade,
  modality    modality not null,
  is_primary  boolean not null default false,
  org_id      text,
  created_at  timestamptz not null default now(),

  unique(employee_id, modality)
);

create index idx_emp_mod_employee on employee_modalities(employee_id);
create index idx_emp_mod_modality on employee_modalities(modality);

-- ─── EQUIPMENT ───────────────────────────────────────────────────────────────

create table equipment (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  asset_tag       text unique,
  modality        modality not null,
  location        text not null,
  room_number     text,
  manufacturer    text,
  model           text,
  serial_number   text,
  status          equipment_status not null default 'OPERATIONAL',
  notes           text,
  last_service    timestamptz,
  next_pm_due     date,
  org_id          text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index idx_equipment_modality on equipment(modality);
create index idx_equipment_status on equipment(status);

-- ─── SERVICE REQUESTS ────────────────────────────────────────────────────────

create table service_requests (
  id              uuid primary key default gen_random_uuid(),
  equipment_id    uuid not null references equipment(id) on delete cascade,
  reported_by     text not null references employees(id) on delete cascade,
  assigned_to     text references employees(id) on delete set null,
  title           text not null,
  description     text not null default '',
  priority        service_request_priority not null default 'MEDIUM',
  status          service_request_status not null default 'OPEN',
  biomed_ticket   text,
  vendor_ref      text,
  resolution      text,
  resolved_at     timestamptz,
  org_id          text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index idx_svc_req_equipment on service_requests(equipment_id);
create index idx_svc_req_status on service_requests(status);

-- ─── SERVICE REQUEST COMMENTS (biomed correspondence) ────────────────────────

create table service_request_comments (
  id                  uuid primary key default gen_random_uuid(),
  service_request_id  uuid not null references service_requests(id) on delete cascade,
  author_id           text not null references employees(id) on delete cascade,
  body                text not null,
  is_biomed           boolean not null default false,
  org_id              text,
  created_at          timestamptz not null default now()
);

create index idx_svc_comment_request on service_request_comments(service_request_id);

-- ─── CALLOUTS (sick calls, late arrivals, no-shows) ──────────────────────────

create table callouts (
  id              uuid primary key default gen_random_uuid(),
  employee_id     text not null references employees(id) on delete cascade,
  shift_id        text references shifts(id) on delete set null,
  type            callout_type not null,
  date            date not null,
  reported_at     timestamptz not null default now(),
  reported_by     text references employees(id) on delete set null,
  coverage_shift_id text references shifts(id) on delete set null,
  covered_by      text references employees(id) on delete set null,
  notes           text,
  org_id          text,
  created_at      timestamptz not null default now()
);

create index idx_callouts_employee on callouts(employee_id);
create index idx_callouts_date on callouts(date);

-- ─── ON-CALL / STANDBY ──────────────────────────────────────────────────────

create table oncall_assignments (
  id              uuid primary key default gen_random_uuid(),
  employee_id     text not null references employees(id) on delete cascade,
  modality        modality,
  start_datetime  timestamptz not null,
  end_datetime    timestamptz not null,
  status          oncall_status not null default 'STANDBY',
  activated_at    timestamptz,
  notes           text,
  org_id          text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  constraint valid_oncall_range check (end_datetime > start_datetime)
);

create index idx_oncall_employee on oncall_assignments(employee_id);
create index idx_oncall_dates on oncall_assignments(start_datetime, end_datetime);

-- ─── MEETINGS ────────────────────────────────────────────────────────────────

create table meetings (
  id              uuid primary key default gen_random_uuid(),
  title           text not null,
  type            meeting_type not null,
  modality        modality,
  scheduled_start timestamptz not null,
  scheduled_end   timestamptz not null,
  location        text,
  virtual_link    text,
  agenda          text,
  minutes         text,
  created_by      text not null references employees(id) on delete cascade,
  recurring_rule  text,
  org_id          text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  constraint valid_meeting_range check (scheduled_end > scheduled_start)
);

create index idx_meetings_type on meetings(type);
create index idx_meetings_date on meetings(scheduled_start);

create table meeting_attendees (
  id          uuid primary key default gen_random_uuid(),
  meeting_id  uuid not null references meetings(id) on delete cascade,
  employee_id text not null references employees(id) on delete cascade,
  rsvp        text not null default 'PENDING',
  attended    boolean,
  org_id      text,

  unique(meeting_id, employee_id)
);

create index idx_meeting_att_meeting on meeting_attendees(meeting_id);

-- ─── LUNCH / BREAK SCHEDULE ─────────────────────────────────────────────────

create table break_schedules (
  id              uuid primary key default gen_random_uuid(),
  employee_id     text not null references employees(id) on delete cascade,
  shift_id        text references shifts(id) on delete set null,
  date            date not null,
  break_type      text not null default 'LUNCH',
  start_time      time not null,
  end_time        time not null,
  org_id          text,
  created_at      timestamptz not null default now(),

  constraint valid_break_range check (end_time > start_time)
);

create index idx_breaks_employee on break_schedules(employee_id);
create index idx_breaks_date on break_schedules(date);

-- ─── DEADLINE TRACKING (CEs, badges, licenses, CPR, etc.) ───────────────────

create table employee_deadlines (
  id              uuid primary key default gen_random_uuid(),
  employee_id     text not null references employees(id) on delete cascade,
  category        deadline_category not null,
  title           text not null,
  due_date        date not null,
  status          deadline_status not null default 'UPCOMING',
  completed_date  date,
  document_url    text,
  notes           text,
  reminder_days   integer[] not null default '{30,14,7,1}',
  org_id          text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index idx_deadlines_employee on employee_deadlines(employee_id);
create index idx_deadlines_due on employee_deadlines(due_date);
create index idx_deadlines_status on employee_deadlines(status);

-- ─── SCHOOL / CLINICAL EDUCATION ─────────────────────────────────────────────

create table schools (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  program         text,
  contact_name    text,
  contact_email   text,
  contact_phone   text,
  org_id          text,
  created_at      timestamptz not null default now()
);

create table students (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  email           text,
  phone           text,
  school_id       uuid not null references schools(id) on delete cascade,
  program_start   date,
  program_end     date,
  status          student_status not null default 'ACTIVE',
  clinical_instructor_id text references employees(id) on delete set null,
  org_id          text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index idx_students_school on students(school_id);
create index idx_students_ci on students(clinical_instructor_id);

create table student_pairings (
  id              uuid primary key default gen_random_uuid(),
  student_id      uuid not null references students(id) on delete cascade,
  tech_id         text not null references employees(id) on delete cascade,
  date            date not null,
  modality        modality,
  assigned_duties text,
  notes           text,
  org_id          text,
  created_at      timestamptz not null default now()
);

create index idx_pairings_student on student_pairings(student_id);
create index idx_pairings_tech on student_pairings(tech_id);
create index idx_pairings_date on student_pairings(date);

create table student_competencies (
  id              uuid primary key default gen_random_uuid(),
  student_id      uuid not null references students(id) on delete cascade,
  competency_name text not null,
  modality        modality,
  status          competency_status not null default 'NOT_STARTED',
  attempts        integer not null default 0,
  signed_off_by   text references employees(id) on delete set null,
  signed_off_at   timestamptz,
  notes           text,
  org_id          text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index idx_competencies_student on student_competencies(student_id);

-- ─── Expand notification_type enum ───────────────────────────────────────────

alter type notification_type add value if not exists 'SHIFT_REMINDER';
alter type notification_type add value if not exists 'DEADLINE_ALERT';
alter type notification_type add value if not exists 'EQUIPMENT_ALERT';
alter type notification_type add value if not exists 'MEETING_REMINDER';
alter type notification_type add value if not exists 'CALLOUT_ALERT';
alter type notification_type add value if not exists 'ONCALL_ALERT';
alter type notification_type add value if not exists 'SCHOOL_UPDATE';

-- ─── Add modality column to shifts ──────────────────────────────────────────

alter table shifts add column if not exists modality modality;
create index if not exists idx_shifts_modality on shifts(modality);

-- ─── Add modality column to employees (primary) ─────────────────────────────

alter table employees add column if not exists primary_modality modality;

-- ─── Updated_at triggers for new tables ──────────────────────────────────────

create trigger set_equipment_updated_at
  before update on equipment
  for each row execute function update_updated_at_column();

create trigger set_service_requests_updated_at
  before update on service_requests
  for each row execute function update_updated_at_column();

create trigger set_oncall_updated_at
  before update on oncall_assignments
  for each row execute function update_updated_at_column();

create trigger set_meetings_updated_at
  before update on meetings
  for each row execute function update_updated_at_column();

create trigger set_deadlines_updated_at
  before update on employee_deadlines
  for each row execute function update_updated_at_column();

create trigger set_students_updated_at
  before update on students
  for each row execute function update_updated_at_column();

create trigger set_competencies_updated_at
  before update on student_competencies
  for each row execute function update_updated_at_column();
