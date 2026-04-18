-- =============================================================================
-- ShiftMX Bulletin Board
-- Departmental bulletin board ("airport monitor") with tiered authorship,
-- audience targeting, acknowledgements, reactions, and comments.
-- =============================================================================

-- ─── ENUM types ──────────────────────────────────────────────────────────────

create type bb_category as enum (
  'ANNOUNCEMENT', 'SAFETY', 'EQUIPMENT', 'SOFTWARE', 'HOSPITAL',
  'MEETING', 'OPS', 'EDUCATION', 'KUDOS', 'SOCIAL'
);

create type bb_priority as enum ('LOW', 'NORMAL', 'HIGH', 'CRITICAL');

create type bb_status as enum ('DRAFT', 'PENDING_APPROVAL', 'PUBLISHED', 'ARCHIVED');

create type bb_board_status as enum (
  'SCHEDULED', 'ACTIVE', 'UPDATED', 'CLEARED', 'URGENT'
);

-- ─── BULLETIN POSTS ──────────────────────────────────────────────────────────

create table bulletin_posts (
  id                 uuid primary key default gen_random_uuid(),
  org_id             text,
  department_id      text,
  category           bb_category not null,
  title              text not null,
  body               text not null,

  author_id          text not null,           -- 'SYSTEM' or employee id
  author_role        text,                    -- Role | 'SYSTEM'

  status             bb_status not null default 'DRAFT',
  board_status       bb_board_status,
  created_at         timestamptz not null default now(),
  published_at       timestamptz,
  updated_at         timestamptz not null default now(),
  archived_at        timestamptz,
  approved_by        text references employees(id) on delete set null,

  audience           jsonb,                   -- { modalities?, shifts?, locations? }
  attachments        jsonb,                   -- BulletinAttachment[]

  priority           bb_priority not null default 'NORMAL',
  pin_until          timestamptz,
  effective_at       timestamptz,
  expires_at         timestamptz,

  requires_ack       boolean not null default false,
  allow_comments     boolean not null default true,
  allow_reactions    boolean not null default true,

  linked_entity_type text,                    -- MEETING | EQUIPMENT | RTO | SHIFT | SERVICE_REQUEST
  linked_entity_id   text
);

create index idx_bulletin_posts_status on bulletin_posts(status);
create index idx_bulletin_posts_category on bulletin_posts(category);
create index idx_bulletin_posts_dept on bulletin_posts(department_id);
create index idx_bulletin_posts_published_at on bulletin_posts(published_at desc);
create index idx_bulletin_posts_pin_until on bulletin_posts(pin_until);
create index idx_bulletin_posts_priority on bulletin_posts(priority);

-- ─── ACKS ────────────────────────────────────────────────────────────────────

create table bulletin_acks (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references bulletin_posts(id) on delete cascade,
  user_id    text not null references employees(id) on delete cascade,
  acked_at   timestamptz not null default now(),
  org_id     text,

  unique(post_id, user_id)
);

create index idx_bulletin_acks_post on bulletin_acks(post_id);
create index idx_bulletin_acks_user on bulletin_acks(user_id);

-- ─── REACTIONS (one per user per post) ───────────────────────────────────────

create table bulletin_reactions (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references bulletin_posts(id) on delete cascade,
  user_id    text not null references employees(id) on delete cascade,
  emoji      text not null,
  created_at timestamptz not null default now(),
  org_id     text,

  unique(post_id, user_id)
);

create index idx_bulletin_reactions_post on bulletin_reactions(post_id);

-- ─── COMMENTS ────────────────────────────────────────────────────────────────

create table bulletin_comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references bulletin_posts(id) on delete cascade,
  author_id  text not null references employees(id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now(),
  org_id     text
);

create index idx_bulletin_comments_post on bulletin_comments(post_id);

-- ─── updated_at trigger ─────────────────────────────────────────────────────

create trigger set_bulletin_posts_updated_at
  before update on bulletin_posts
  for each row execute function update_updated_at_column();

-- ─── RLS ─────────────────────────────────────────────────────────────────────

alter table bulletin_posts     enable row level security;
alter table bulletin_acks      enable row level security;
alter table bulletin_reactions enable row level security;
alter table bulletin_comments  enable row level security;

-- bulletin_posts: readable to everyone in the same department (published only),
-- authors can read their own drafts, managers/leads can read everything in dept.
create policy "bulletin_posts_select"
  on bulletin_posts for select
  to authenticated
  using (
    (department_id is null or department_id = public.current_department())
    and (
      status = 'PUBLISHED'
      or author_id = public.current_employee_id()
      or public.is_manager_or_lead()
    )
  );

-- Insert: any authenticated employee may create a post in their department.
-- App layer enforces staff → KUDOS/SOCIAL auto-publish, others queue as PENDING_APPROVAL.
create policy "bulletin_posts_insert"
  on bulletin_posts for insert
  to authenticated
  with check (
    author_id = public.current_employee_id()
    and (department_id is null or department_id = public.current_department())
  );

-- Update: author may update their own drafts; managers/leads may update anything in dept.
create policy "bulletin_posts_update"
  on bulletin_posts for update
  to authenticated
  using (
    (author_id = public.current_employee_id() and status in ('DRAFT', 'PENDING_APPROVAL'))
    or public.is_manager_or_lead()
  );

-- Delete: author (if still draft) or manager/lead.
create policy "bulletin_posts_delete"
  on bulletin_posts for delete
  to authenticated
  using (
    (author_id = public.current_employee_id() and status = 'DRAFT')
    or public.is_manager_or_lead()
  );

-- Acks: users can see their own and dept aggregates; insert their own.
create policy "bulletin_acks_select"
  on bulletin_acks for select
  to authenticated
  using (
    user_id = public.current_employee_id()
    or public.is_manager_or_lead()
    or exists (
      select 1 from bulletin_posts p
      where p.id = bulletin_acks.post_id
        and (p.department_id is null or p.department_id = public.current_department())
    )
  );

create policy "bulletin_acks_insert"
  on bulletin_acks for insert
  to authenticated
  with check (user_id = public.current_employee_id());

create policy "bulletin_acks_delete"
  on bulletin_acks for delete
  to authenticated
  using (user_id = public.current_employee_id());

-- Reactions: same shape as acks.
create policy "bulletin_reactions_select"
  on bulletin_reactions for select
  to authenticated
  using (
    exists (
      select 1 from bulletin_posts p
      where p.id = bulletin_reactions.post_id
        and (p.department_id is null or p.department_id = public.current_department())
    )
  );

create policy "bulletin_reactions_insert"
  on bulletin_reactions for insert
  to authenticated
  with check (user_id = public.current_employee_id());

create policy "bulletin_reactions_update"
  on bulletin_reactions for update
  to authenticated
  using (user_id = public.current_employee_id());

create policy "bulletin_reactions_delete"
  on bulletin_reactions for delete
  to authenticated
  using (user_id = public.current_employee_id());

-- Comments: dept-scoped read; author writes/deletes; manager/lead moderates.
create policy "bulletin_comments_select"
  on bulletin_comments for select
  to authenticated
  using (
    exists (
      select 1 from bulletin_posts p
      where p.id = bulletin_comments.post_id
        and (p.department_id is null or p.department_id = public.current_department())
    )
  );

create policy "bulletin_comments_insert"
  on bulletin_comments for insert
  to authenticated
  with check (author_id = public.current_employee_id());

create policy "bulletin_comments_delete"
  on bulletin_comments for delete
  to authenticated
  using (
    author_id = public.current_employee_id()
    or public.is_manager_or_lead()
  );
