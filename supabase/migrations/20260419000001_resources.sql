-- =============================================================================
-- ShiftMX Resources Library
--
-- Institutional knowledge layer: policies/SOPs, curated external links,
-- uploaded files, in-app markdown articles, training materials, downloadable
-- forms, and a contact directory — all discriminated by `kind` on a single
-- table so one query feeds the Resources page.
--
-- Authorship: MANAGER/LEAD only (employees read-only).
-- Scope:      org-wide (department_id null) or department-scoped.
-- Storage:    private `resources` bucket; file_path points at an object there.
--             API layer issues short-TTL signed URLs — never expose raw paths.
-- =============================================================================

-- ─── ENUM types ──────────────────────────────────────────────────────────────

create type resource_kind as enum (
  'POLICY',    -- institutional policy / SOP (markdown body)
  'LINK',      -- curated external tool link (url)
  'FILE',      -- uploaded document (file_path)
  'ARTICLE',   -- in-app knowledge base article (markdown body)
  'TRAINING',  -- training / education material (body + optional url/file)
  'FORM',      -- downloadable form (file_path; read-only)
  'CONTACT'    -- contact directory entry (contact_* fields)
);

create type resource_status as enum ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- ─── RESOURCES ───────────────────────────────────────────────────────────────

create table resources (
  id                uuid primary key default gen_random_uuid(),
  org_id            text,
  department_id     text,                    -- null = org-wide
  kind              resource_kind not null,
  status            resource_status not null default 'DRAFT',

  title             text not null,
  summary           text,
  body_md           text,                    -- POLICY / ARTICLE / TRAINING
  url               text,                    -- LINK / TRAINING (optional)

  -- FILE / FORM
  file_path         text,                    -- storage object path in `resources` bucket
  file_mime         text,
  file_size_bytes   bigint,

  -- CONTACT
  contact_name      text,
  contact_role      text,
  contact_phone     text,
  contact_email     text,
  contact_pager     text,

  tags              text[] not null default '{}',
  pinned            boolean not null default false,

  -- Forward-compat for v1.1 policy acknowledgement workflow. Schema-only for now.
  requires_ack      boolean not null default false,

  author_id         text not null references employees(id) on delete restrict,
  approved_by       text references employees(id) on delete set null,

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  published_at      timestamptz,
  archived_at       timestamptz
  -- NOTE: a tsvector generated column was considered for full-text search but
  -- removed because neither `to_tsvector(text, text)` nor the `regconfig`-cast
  -- variant is IMMUTABLE in the context Postgres requires for generated
  -- columns (regconfig name resolution is search_path-dependent, hence
  -- STABLE). If FTS becomes a need, add a migration that introduces a
  -- wrapper function pinned to search_path and marked IMMUTABLE, then index
  -- `title || summary || body_md` through it. Client-side substring search
  -- over title/summary/tags/body covers v1 library volumes comfortably.
);

create index idx_resources_org_kind       on resources(org_id, kind);
create index idx_resources_department     on resources(department_id);
create index idx_resources_status_pub     on resources(status, pinned desc, published_at desc);
create index idx_resources_kind_status    on resources(kind, status);
create index idx_resources_tags_gin       on resources using gin (tags);

-- ─── RESOURCE VIEWS (lightweight analytics) ──────────────────────────────────
-- Lets supervisors see which docs employees actually reference.
create table resource_views (
  id           uuid primary key default gen_random_uuid(),
  resource_id  uuid not null references resources(id) on delete cascade,
  user_id      text not null references employees(id) on delete cascade,
  viewed_at    timestamptz not null default now(),
  org_id       text
);

create index idx_resource_views_resource on resource_views(resource_id);
create index idx_resource_views_user     on resource_views(user_id);

-- ─── updated_at trigger (reuses shared helper) ───────────────────────────────

create trigger set_resources_updated_at
  before update on resources
  for each row execute function update_updated_at_column();

-- ─── Private storage bucket for uploads ──────────────────────────────────────
-- Idempotent: do nothing if the bucket already exists.
insert into storage.buckets (id, name, public)
values ('resources', 'resources', false)
on conflict (id) do nothing;

-- ─── RLS ─────────────────────────────────────────────────────────────────────

alter table resources       enable row level security;
alter table resource_views  enable row level security;

-- resources: read for same-dept employees (or org-wide resources) when PUBLISHED;
--            authors see their own drafts; managers/leads see everything in dept.
create policy "resources_select"
  on resources for select
  to authenticated
  using (
    (department_id is null or department_id = public.current_department())
    and (
      status = 'PUBLISHED'
      or author_id = public.current_employee_id()
      or public.is_manager_or_lead()
    )
  );

-- Insert: supervisors only. App layer forces author_id = current user.
create policy "resources_insert"
  on resources for insert
  to authenticated
  with check (
    public.is_manager_or_lead()
    and author_id = public.current_employee_id()
    and (department_id is null or department_id = public.current_department())
  );

-- Update / delete: supervisors only.
create policy "resources_update"
  on resources for update
  to authenticated
  using (public.is_manager_or_lead());

create policy "resources_delete"
  on resources for delete
  to authenticated
  using (public.is_manager_or_lead());

-- resource_views: user writes their own view event; supervisors read dept aggregates;
-- employees can read their own view history.
create policy "resource_views_select"
  on resource_views for select
  to authenticated
  using (
    user_id = public.current_employee_id()
    or public.is_manager_or_lead()
  );

create policy "resource_views_insert"
  on resource_views for insert
  to authenticated
  with check (user_id = public.current_employee_id());

-- ─── Storage RLS for the `resources` bucket ──────────────────────────────────
-- Authenticated reads for all org members (content gated upstream by `resources`
-- row RLS + signed URLs from the API layer). Writes restricted to supervisors.
create policy "resources_bucket_read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'resources');

create policy "resources_bucket_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'resources'
    and public.is_manager_or_lead()
  );

create policy "resources_bucket_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'resources'
    and public.is_manager_or_lead()
  );

create policy "resources_bucket_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'resources'
    and public.is_manager_or_lead()
  );

-- ─── Realtime ────────────────────────────────────────────────────────────────
-- Add `resources` to the realtime publication so supervisor edits propagate live.
-- RLS is re-evaluated per subscriber, so employees only stream rows they can see.
do $$
begin
  begin alter publication supabase_realtime add table resources;
    exception when duplicate_object then null;
  end;
end$$;

-- ─── Linter hardening parity ────────────────────────────────────────────────
-- (No new SECURITY DEFINER functions are introduced here; the shared
--  update_updated_at_column helper already has its search_path pinned by
--  migration 20260418000002_rls_hardening.sql.)
