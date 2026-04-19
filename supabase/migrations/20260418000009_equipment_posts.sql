-- =============================================================================
-- Equipment page rework: staff heads-up log (NOT biomed/vendor ticketing).
--   * equipment_updates      — Status Board history. Anyone can post.
--   * equipment_post_policy  — Per-department gate for service-request posting.
--   * service_requests       — free-text equipment_ref + external reference_number.
-- =============================================================================

-- ── Service Requests: free-text equipment ref + external ticket ref ───────────
alter table service_requests
  alter column equipment_id drop not null;

alter table service_requests
  add column if not exists equipment_ref    text,
  add column if not exists reference_number text;

-- ── Equipment Updates (Status Board history) ──────────────────────────────────
create table if not exists equipment_updates (
  id               uuid primary key default gen_random_uuid(),
  equipment_ref    text not null,
  status           equipment_status not null,
  note             text,
  posted_by        text references employees(id) on delete set null,
  department       text,
  org_id           uuid references organizations(id) on delete cascade,
  created_at       timestamptz not null default now()
);

create index if not exists equipment_updates_org_created_idx
  on equipment_updates (org_id, created_at desc);
create index if not exists equipment_updates_ref_idx
  on equipment_updates (equipment_ref);

alter table equipment_updates enable row level security;

drop policy if exists equipment_updates_select on equipment_updates;
create policy equipment_updates_select on equipment_updates for select
  using (
    org_id is null
    or exists (
      select 1 from employees e
      where e.auth_user_id = auth.uid()
        and e.org_id::text = equipment_updates.org_id::text
    )
  );

drop policy if exists equipment_updates_insert on equipment_updates;
create policy equipment_updates_insert on equipment_updates for insert
  with check (
    org_id is null
    or exists (
      select 1 from employees e
      where e.auth_user_id = auth.uid()
        and e.org_id::text = equipment_updates.org_id::text
    )
  );

-- ── Equipment Post Policy (per-department gating for SR posting) ─────────────
create table if not exists equipment_post_policy (
  department           text not null,
  org_id               uuid not null references organizations(id) on delete cascade,
  service_post_mode    text not null default 'ALL_STAFF'
    check (service_post_mode in ('ALL_STAFF', 'MANAGER_ONLY', 'ALLOWLIST')),
  service_post_allowlist text[] not null default '{}',
  updated_at           timestamptz not null default now(),
  updated_by           text references employees(id) on delete set null,
  primary key (department, org_id)
);

alter table equipment_post_policy enable row level security;

drop policy if exists equipment_post_policy_select on equipment_post_policy;
create policy equipment_post_policy_select on equipment_post_policy for select
  using (
    exists (
      select 1 from employees e
      where e.auth_user_id = auth.uid()
        and e.org_id::text = equipment_post_policy.org_id::text
    )
  );

drop policy if exists equipment_post_policy_upsert on equipment_post_policy;
create policy equipment_post_policy_upsert on equipment_post_policy for all
  using (
    exists (
      select 1 from employees e
      where e.auth_user_id = auth.uid()
        and e.org_id::text = equipment_post_policy.org_id::text
        and e.role = 'MANAGER'
    )
  )
  with check (
    exists (
      select 1 from employees e
      where e.auth_user_id = auth.uid()
        and e.org_id::text = equipment_post_policy.org_id::text
        and e.role = 'MANAGER'
    )
  );

-- Default policy row per distinct department in this org (ALL_STAFF default).
do $$
declare
  _org_id uuid;
begin
  select id into _org_id from organizations where slug = 'radiology-dev';
  if _org_id is null then return; end if;

  insert into equipment_post_policy (department, org_id, service_post_mode)
  select distinct coalesce(department, 'General'), _org_id, 'ALL_STAFF'
    from employees
    where org_id = _org_id and id <> 'unassigned'
  on conflict (department, org_id) do nothing;
end $$;
