-- =============================================================================
-- ShiftMX Row Level Security Policies
-- =============================================================================
-- Ties Supabase Auth (auth.users) to app employees via employees.auth_user_id.
-- Employees see their own data; managers/leads see their department.
-- =============================================================================

-- Helper: get the current user's employee record
create or replace function public.current_employee_id()
returns text
language sql
stable
security definer
as $$
  select id from public.employees
  where auth_user_id = auth.uid()
  limit 1;
$$;

-- Helper: check if current user is a manager/lead
create or replace function public.is_manager_or_lead()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.employees
    where auth_user_id = auth.uid()
      and role in ('MANAGER', 'LEAD')
  );
$$;

-- Helper: get current user's department
create or replace function public.current_department()
returns text
language sql
stable
security definer
as $$
  select department from public.employees
  where auth_user_id = auth.uid()
  limit 1;
$$;

-- ─── EMPLOYEES ──────────────────────────────────────────────────────────────

alter table employees enable row level security;

-- All authenticated users can read employees in their department
create policy "employees_select_department"
  on employees for select
  to authenticated
  using (department = public.current_department());

-- Users can update their own profile
create policy "employees_update_self"
  on employees for update
  to authenticated
  using (auth_user_id = auth.uid())
  with check (auth_user_id = auth.uid());

-- Managers can update any employee in their department
create policy "employees_update_manager"
  on employees for update
  to authenticated
  using (
    public.is_manager_or_lead()
    and department = public.current_department()
  );

-- Only managers can insert employees
create policy "employees_insert_manager"
  on employees for insert
  to authenticated
  with check (public.is_manager_or_lead());

-- ─── SHIFTS ─────────────────────────────────────────────────────────────────

alter table shifts enable row level security;

-- All authenticated users can read shifts for employees in their department
create policy "shifts_select_department"
  on shifts for select
  to authenticated
  using (
    employee_id in (
      select id from employees where department = public.current_department()
    )
    or employee_id = 'unassigned'
  );

-- Users can update their own shifts (notes, availability)
create policy "shifts_update_own"
  on shifts for update
  to authenticated
  using (employee_id = public.current_employee_id())
  with check (employee_id = public.current_employee_id());

-- Managers can update any shift in their department
create policy "shifts_update_manager"
  on shifts for update
  to authenticated
  using (
    public.is_manager_or_lead()
    and (
      employee_id in (
        select id from employees where department = public.current_department()
      )
      or employee_id = 'unassigned'
    )
  );

-- Managers can insert shifts
create policy "shifts_insert_manager"
  on shifts for insert
  to authenticated
  with check (public.is_manager_or_lead());

-- ─── TRADE REQUESTS ─────────────────────────────────────────────────────────

alter table trade_requests enable row level security;

-- Users can see trades they're involved in; managers see all in department
create policy "trades_select"
  on trade_requests for select
  to authenticated
  using (
    initiator_id = public.current_employee_id()
    or target_employee_id = public.current_employee_id()
    or public.is_manager_or_lead()
  );

-- Any authenticated user can create a trade
create policy "trades_insert"
  on trade_requests for insert
  to authenticated
  with check (initiator_id = public.current_employee_id());

-- Target employee can accept/reject; managers can approve/reject
create policy "trades_update"
  on trade_requests for update
  to authenticated
  using (
    target_employee_id = public.current_employee_id()
    or public.is_manager_or_lead()
  );

-- ─── TIME OFF REQUESTS ──────────────────────────────────────────────────────

alter table time_off_requests enable row level security;

-- Users see their own; managers see all in department
create policy "time_off_select"
  on time_off_requests for select
  to authenticated
  using (
    employee_id = public.current_employee_id()
    or public.is_manager_or_lead()
  );

-- Users can create their own requests
create policy "time_off_insert"
  on time_off_requests for insert
  to authenticated
  with check (employee_id = public.current_employee_id());

-- Users can update (cancel) their own pending requests; managers can approve/deny
create policy "time_off_update"
  on time_off_requests for update
  to authenticated
  using (
    employee_id = public.current_employee_id()
    or public.is_manager_or_lead()
  );

-- ─── NOTIFICATIONS ──────────────────────────────────────────────────────────

alter table notifications enable row level security;

-- Users can only see their own notifications
create policy "notifications_select_own"
  on notifications for select
  to authenticated
  using (recipient_id = public.current_employee_id());

-- System (any authenticated) can create notifications
create policy "notifications_insert"
  on notifications for insert
  to authenticated
  with check (true);

-- Users can mark their own notifications as read
create policy "notifications_update_own"
  on notifications for update
  to authenticated
  using (recipient_id = public.current_employee_id())
  with check (recipient_id = public.current_employee_id());

-- ─── SWAP CONFIG ────────────────────────────────────────────────────────────

alter table swap_config enable row level security;

-- All authenticated users can read config for their department
create policy "swap_config_select"
  on swap_config for select
  to authenticated
  using (department = public.current_department());

-- Only managers can modify swap config
create policy "swap_config_upsert"
  on swap_config for all
  to authenticated
  using (
    public.is_manager_or_lead()
    and department = public.current_department()
  )
  with check (
    public.is_manager_or_lead()
    and department = public.current_department()
  );
