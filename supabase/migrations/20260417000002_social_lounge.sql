-- =============================================================================
-- ShiftMX Social Lounge
-- Team-building surface separate from the Bulletin Board. Hybrid topology:
--   • LOBBY  — dept-wide threaded feed (LinkedIn-style)
--   • LOUNGE — modality-scoped chat (WhatsApp-style)
--   • CREW   — shift-pattern chat (Night, Weekend, etc.)
--   • DM     — two-member direct messages
--
-- Design notes:
--   • PHI hard-block is enforced in the app layer (client + server). DB keeps
--     audit data if a violation sneaks through (soft-delete + report trail).
--   • Retention: default 90 days, configurable per room via retention_days.
--   • Reactions are multi-emoji per user (unlike BB's one-per-user).
-- =============================================================================

-- ─── ENUMs ───────────────────────────────────────────────────────────────────

create type social_room_type as enum ('LOBBY', 'LOUNGE', 'CREW', 'DM');

create type social_post_kind as enum (
  'TEXT', 'IMAGE', 'GIF', 'POLL', 'KUDOS', 'AUTO'
);

create type social_report_status as enum (
  'OPEN', 'REVIEWED', 'ACTIONED', 'DISMISSED'
);

create type social_shift_pattern as enum ('DAY', 'EVE', 'NIGHT', 'WEEKEND');

-- ─── ROOMS ───────────────────────────────────────────────────────────────────

create table social_rooms (
  id                 uuid primary key default gen_random_uuid(),
  org_id             text,
  department_id      text,
  type               social_room_type not null,
  name               text not null,
  description        text,
  modality           modality,                   -- only for LOUNGE
  shift_pattern      social_shift_pattern,       -- only for CREW
  dm_member_ids      text[],                     -- exactly 2 for DM, null otherwise
  retention_days     integer not null default 90,
  quiet_hours_start  text,                       -- 'HH:MM'
  quiet_hours_end    text,                       -- 'HH:MM'
  created_at         timestamptz not null default now(),
  archived_at        timestamptz,

  -- Shape invariants
  constraint social_rooms_lounge_has_modality
    check (type <> 'LOUNGE' or modality is not null),
  constraint social_rooms_crew_has_pattern
    check (type <> 'CREW' or shift_pattern is not null),
  constraint social_rooms_dm_has_members
    check (type <> 'DM' or (dm_member_ids is not null and array_length(dm_member_ids, 1) = 2))
);

create index idx_social_rooms_dept on social_rooms(department_id);
create index idx_social_rooms_type on social_rooms(type);
create index idx_social_rooms_modality on social_rooms(modality);
create index idx_social_rooms_shift_pattern on social_rooms(shift_pattern);
create index idx_social_rooms_dm_members on social_rooms using gin(dm_member_ids);

-- ─── MEMBERSHIPS ─────────────────────────────────────────────────────────────

create table social_memberships (
  room_id                 uuid not null references social_rooms(id) on delete cascade,
  user_id                 text not null references employees(id) on delete cascade,
  role                    text not null default 'MEMBER',  -- MEMBER | MODERATOR
  joined_at               timestamptz not null default now(),
  muted_until             timestamptz,
  last_read_at            timestamptz,
  notifications_enabled   boolean not null default true,
  org_id                  text,

  primary key (room_id, user_id)
);

create index idx_social_memberships_user on social_memberships(user_id);

-- ─── POSTS ───────────────────────────────────────────────────────────────────

create table social_posts (
  id              uuid primary key default gen_random_uuid(),
  org_id          text,
  room_id         uuid not null references social_rooms(id) on delete cascade,
  parent_post_id  uuid references social_posts(id) on delete cascade,
  author_id       text not null,            -- 'SYSTEM' for AUTO posts
  kind            social_post_kind not null default 'TEXT',
  body            text,
  payload         jsonb,                    -- kind-specific: poll/kudos/image/gif/auto
  mentions        text[],
  hashtags        text[],
  reply_count     integer not null default 0,
  created_at      timestamptz not null default now(),
  edited_at       timestamptz,
  deleted_at      timestamptz,              -- moderator soft-delete
  archived_at     timestamptz               -- retention cutoff (set by scheduled job)
);

create index idx_social_posts_room_created on social_posts(room_id, created_at desc);
create index idx_social_posts_parent on social_posts(parent_post_id);
create index idx_social_posts_author on social_posts(author_id);
create index idx_social_posts_kind on social_posts(kind);
create index idx_social_posts_not_archived on social_posts(archived_at) where archived_at is null;

-- Maintain parent.reply_count from child inserts/soft-deletes.
create or replace function social_posts_bump_reply_count()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' and new.parent_post_id is not null then
    update social_posts set reply_count = reply_count + 1
      where id = new.parent_post_id;
  elsif tg_op = 'UPDATE' and new.parent_post_id is not null
        and old.deleted_at is null and new.deleted_at is not null then
    update social_posts set reply_count = greatest(reply_count - 1, 0)
      where id = new.parent_post_id;
  elsif tg_op = 'DELETE' and old.parent_post_id is not null then
    update social_posts set reply_count = greatest(reply_count - 1, 0)
      where id = old.parent_post_id;
  end if;
  return coalesce(new, old);
end;
$$;

create trigger trg_social_posts_bump_reply_count
  after insert or update or delete on social_posts
  for each row execute function social_posts_bump_reply_count();

-- ─── REACTIONS (multi-emoji per user per post) ──────────────────────────────

create table social_reactions (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references social_posts(id) on delete cascade,
  user_id    text not null references employees(id) on delete cascade,
  emoji      text not null,
  created_at timestamptz not null default now(),
  org_id     text,

  unique (post_id, user_id, emoji)
);

create index idx_social_reactions_post on social_reactions(post_id);

-- ─── REPORTS ─────────────────────────────────────────────────────────────────

create table social_reports (
  id            uuid primary key default gen_random_uuid(),
  org_id        text,
  post_id       uuid not null references social_posts(id) on delete cascade,
  reporter_id   text not null references employees(id) on delete cascade,
  reason        text not null,
  status        social_report_status not null default 'OPEN',
  resolved_by   text references employees(id) on delete set null,
  resolved_at   timestamptz,
  created_at    timestamptz not null default now()
);

create index idx_social_reports_status on social_reports(status);
create index idx_social_reports_post on social_reports(post_id);

-- ─── CONFIG (per-org) ────────────────────────────────────────────────────────

create table social_config (
  org_id                           text primary key,
  social_enabled                   boolean not null default true,
  auto_post_birthdays              boolean not null default true,
  auto_post_anniversaries          boolean not null default true,
  auto_post_welcome                boolean not null default true,
  retention_days                   integer not null default 90,
  quiet_hours_start                text not null default '20:00',
  quiet_hours_end                  text not null default '06:00',
  profanity_warning                boolean not null default true,
  phi_hard_block                   boolean not null default true,
  allow_gifs                       boolean not null default true,
  allow_images                     boolean not null default true,
  allow_polls                      boolean not null default true,
  kudos_cross_post_to_bulletin     boolean not null default true,
  updated_at                       timestamptz not null default now()
);

create trigger set_social_config_updated_at
  before update on social_config
  for each row execute function update_updated_at_column();

-- =============================================================================
-- RLS
--
-- Privacy model (important):
--   • Membership is the gate. Managers/leads are NOT granted a "peek" into
--     rooms they haven't joined. This preserves the peer-to-peer trust model
--     HR requires for interpersonal chat.
--   • Managers/leads CAN see dept rooms they are members of (they join the
--     Lobby/Lounge/Crew like anyone else — they see only what's posted in the
--     open). They can still moderate content in rooms they belong to.
--   • DMs are ALWAYS two-party confidential. No manager override. Ever.
--     A DM's content is only visible to the two `dm_member_ids`.
--   • Moderation of reported content goes through a narrow SECURITY DEFINER
--     RPC (`social_moderate_fetch_post`) that only works when an OPEN report
--     exists on the post. This lets HR review a specific reported post
--     without granting blanket read access to entire rooms/DMs.
-- =============================================================================

alter table social_rooms       enable row level security;
alter table social_memberships enable row level security;
alter table social_posts       enable row level security;
alter table social_reactions   enable row level security;
alter table social_reports     enable row level security;
alter table social_config      enable row level security;

-- Helper: is the caller a member of this room?
create or replace function public.is_social_room_member(_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from social_memberships
    where room_id = _room_id
      and user_id = public.current_employee_id()
  );
$$;

-- Helper: is the room a 1:1 DM? (used to forbid manager moderation of DMs)
create or replace function public.is_dm_room(_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from social_rooms
    where id = _room_id and type = 'DM'
  );
$$;

-- Helper: caller is a manager/lead AND is a member of this non-DM room.
-- This is the ONLY path that grants moderation powers in-room.
create or replace function public.can_moderate_room(_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_manager_or_lead()
     and public.is_social_room_member(_room_id)
     and not public.is_dm_room(_room_id);
$$;

-- ─── social_rooms ─────────────────────────────────────────────────────
-- Select: members only. Managers are not special — they see rooms they belong to.
create policy "social_rooms_select"
  on social_rooms for select
  to authenticated
  using (public.is_social_room_member(id));

-- Insert: managers/leads create non-DM rooms in their dept. DMs self-create.
create policy "social_rooms_insert"
  on social_rooms for insert
  to authenticated
  with check (
    (type <> 'DM'
     and public.is_manager_or_lead()
     and (department_id is null or department_id = public.current_department()))
    or (type = 'DM'
        and dm_member_ids is not null
        and public.current_employee_id() = any(dm_member_ids))
  );

-- Update/archive: moderators of the room (never DMs).
create policy "social_rooms_update"
  on social_rooms for update
  to authenticated
  using (public.can_moderate_room(id));

-- ─── social_memberships ───────────────────────────────────────────────
-- Select: your own memberships; members see the member list of shared rooms.
create policy "social_memberships_select"
  on social_memberships for select
  to authenticated
  using (
    user_id = public.current_employee_id()
    or public.is_social_room_member(room_id)
  );

-- Insert: self-join for auto-provisioned rooms (Lobby/Lounge/Crew);
-- moderators add others to non-DM rooms they moderate.
create policy "social_memberships_insert"
  on social_memberships for insert
  to authenticated
  with check (
    user_id = public.current_employee_id()
    or public.can_moderate_room(room_id)
  );

-- Update: you update your own mute/notification/last_read; mod updates in-room.
create policy "social_memberships_update"
  on social_memberships for update
  to authenticated
  using (
    user_id = public.current_employee_id()
    or public.can_moderate_room(room_id)
  );

-- Delete: self-leave or moderator removal (never DMs — DMs are peer-only).
create policy "social_memberships_delete"
  on social_memberships for delete
  to authenticated
  using (
    user_id = public.current_employee_id()
    or public.can_moderate_room(room_id)
  );

-- ─── social_posts ─────────────────────────────────────────────────────
-- Select: only members of the room. Moderators see soft-deleted posts in
-- rooms they moderate (NOT DMs). For reports by users outside the room,
-- managers must use `social_moderate_fetch_post` RPC.
create policy "social_posts_select"
  on social_posts for select
  to authenticated
  using (
    public.is_social_room_member(room_id)
    and (deleted_at is null or public.can_moderate_room(room_id))
  );

-- Insert: author must be caller, and caller must be a room member.
create policy "social_posts_insert"
  on social_posts for insert
  to authenticated
  with check (
    author_id = public.current_employee_id()
    and public.is_social_room_member(room_id)
  );

-- Update: author edits within 15 min; in-room moderator can soft-delete
-- (never in DMs — both parties own DM content equally).
create policy "social_posts_update"
  on social_posts for update
  to authenticated
  using (
    (author_id = public.current_employee_id()
     and created_at > now() - interval '15 minutes')
    or public.can_moderate_room(room_id)
  );

-- Delete: same rule as update.
create policy "social_posts_delete"
  on social_posts for delete
  to authenticated
  using (
    (author_id = public.current_employee_id()
     and created_at > now() - interval '15 minutes')
    or public.can_moderate_room(room_id)
  );

-- ─── Moderation RPC: fetch a reported post ───────────────────────────
-- The ONLY sanctioned path for a manager to view a post they aren't already
-- entitled to see. Requires: caller is manager/lead AND an OPEN report exists
-- on the target post. Returns a single row or nothing. DMs included — a valid
-- harassment report against a DM can be reviewed, but only once filed.
create or replace function public.social_moderate_fetch_post(_post_id uuid)
returns setof social_posts
language sql
stable
security definer
set search_path = public
as $$
  select p.*
    from social_posts p
   where p.id = _post_id
     and public.is_manager_or_lead()
     and exists (
       select 1 from social_reports r
        where r.post_id = _post_id
          and r.status = 'OPEN'
     );
$$;

revoke all on function public.social_moderate_fetch_post(uuid) from public;
grant execute on function public.social_moderate_fetch_post(uuid) to authenticated;

-- ─── social_reactions ─────────────────────────────────────────────────
create policy "social_reactions_select"
  on social_reactions for select
  to authenticated
  using (
    exists (
      select 1 from social_posts p
      where p.id = social_reactions.post_id
        and public.is_social_room_member(p.room_id)
    )
  );

create policy "social_reactions_insert"
  on social_reactions for insert
  to authenticated
  with check (user_id = public.current_employee_id());

create policy "social_reactions_delete"
  on social_reactions for delete
  to authenticated
  using (user_id = public.current_employee_id());

-- ─── social_reports ───────────────────────────────────────────────────
-- Select: reporter sees their own; managers see everything.
create policy "social_reports_select"
  on social_reports for select
  to authenticated
  using (
    reporter_id = public.current_employee_id()
    or public.is_manager_or_lead()
  );

create policy "social_reports_insert"
  on social_reports for insert
  to authenticated
  with check (reporter_id = public.current_employee_id());

-- Update (resolve): manager/lead only.
create policy "social_reports_update"
  on social_reports for update
  to authenticated
  using (public.is_manager_or_lead());

-- ─── social_config ────────────────────────────────────────────────────
create policy "social_config_select"
  on social_config for select
  to authenticated
  using (true);

create policy "social_config_upsert"
  on social_config for insert
  to authenticated
  with check (public.is_manager_or_lead());

create policy "social_config_update"
  on social_config for update
  to authenticated
  using (public.is_manager_or_lead());

-- =============================================================================
-- Storage bucket for Social Lounge images/GIFs
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'social-media',
  'social-media',
  false,
  10 * 1024 * 1024,  -- 10 MB
  array['image/png','image/jpeg','image/webp','image/gif']
)
on conflict (id) do nothing;

-- Select: any authenticated user can fetch by key. Privacy is enforced via
-- unguessable UUID paths AND by app layer serving signed URLs only to room
-- members. Post content (text/captions) is RLS-protected in social_posts, so
-- an attacker with a key would only get an image, not context. Harden further
-- in Phase E via a storage-object-gate edge function if needed.
create policy "social-media-read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'social-media');

-- Insert/update/delete: author must own the path prefix = <employee_id>/...
create policy "social-media-write"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'social-media'
    and (storage.foldername(name))[1] = public.current_employee_id()
  );

create policy "social-media-update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'social-media'
    and (storage.foldername(name))[1] = public.current_employee_id()
  );

create policy "social-media-delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'social-media'
    and (
      (storage.foldername(name))[1] = public.current_employee_id()
      or public.is_manager_or_lead()
    )
  );
