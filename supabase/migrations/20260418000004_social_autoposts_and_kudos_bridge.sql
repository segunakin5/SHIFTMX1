-- =============================================================================
-- Phase H — Auto-posts + Kudos → Bulletin bridge
--
-- Two features:
--   1. Kudos cross-post trigger. When a KUDOS post is inserted and the org's
--      `social_config.kudos_cross_post_to_bulletin` flag is on, we also insert
--      a SOCIAL-category bulletin_posts row and stash its id back onto the
--      original kudos payload so the UI can link them.
--   2. Auto-post engine. `social_run_auto_posts()` generates BIRTHDAY,
--      ANNIVERSARY, and WELCOME posts into each department's LOBBY room based
--      on new `employees.birth_date` / `hire_date` columns. Idempotent — safe
--      to run more than once per day (guards against duplicate posts).
--
-- All helper functions are SECURITY DEFINER with a locked `search_path`, per
-- the Phase E RLS hardening pattern. They are invoked either by this DB (the
-- Kudos trigger) or by an Edge Function using the service-role key, never
-- directly by client code.
-- =============================================================================

-- ─── 1. Employee date columns (nullable — existing rows unaffected) ─────────
alter table employees add column if not exists birth_date date;
alter table employees add column if not exists hire_date  date;

-- Birthday lookup: match month+day, ignore year. Expression index keeps it cheap.
-- Use an immutable int expression (MMDD) so Postgres allows it in an index.
create index if not exists idx_employees_birth_mmdd
  on employees ((extract(month from birth_date)::int * 100 + extract(day from birth_date)::int))
  where birth_date is not null;

-- Anniversary lookup: same idea for hire_date anniversaries + welcome window.
create index if not exists idx_employees_hire_date
  on employees (hire_date)
  where hire_date is not null;


-- ─── 2. Kudos → Bulletin cross-post trigger ──────────────────────────────────
create or replace function public.social_cross_post_kudos_to_bulletin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  _cfg_enabled   boolean;
  _recipient     text;
  _recipient_nm  text;
  _note          text;
  _author_name   text;
  _dept          text;
  _bulletin_id   uuid;
begin
  -- Only react to fresh Kudos posts. Re-fires on edit would duplicate.
  if new.kind <> 'KUDOS' or new.deleted_at is not null then
    return new;
  end if;

  -- Per-org toggle. Default behavior when config row is missing = ON (matches
  -- the `default true` on social_config.kudos_cross_post_to_bulletin).
  select coalesce(kudos_cross_post_to_bulletin, true)
    into _cfg_enabled
    from social_config
   where coalesce(org_id, '') = coalesce(new.org_id, '')
   limit 1;

  if _cfg_enabled is null then
    _cfg_enabled := true;
  end if;

  if not _cfg_enabled then
    return new;
  end if;

  -- Extract kudos payload fields. Bail if malformed.
  _recipient    := new.payload->>'recipientId';
  _recipient_nm := new.payload->>'recipientName';
  _note         := new.payload->>'note';

  if _recipient is null or _recipient_nm is null then
    return new;
  end if;

  -- Resolve author + dept for the bulletin row.
  select name, department into _author_name, _dept
    from employees where id = new.author_id;

  if _dept is null then
    select department into _dept from employees where id = _recipient;
  end if;

  insert into bulletin_posts (
    org_id, department_id, category, title, body,
    author_id, author_role, status, board_status,
    priority, published_at, requires_ack, allow_comments, allow_reactions,
    linked_entity_type, linked_entity_id
  ) values (
    new.org_id,
    _dept,
    'KUDOS',
    'Kudos for ' || _recipient_nm,
    coalesce(_author_name, 'A teammate') ||
      ' gave kudos to ' || _recipient_nm ||
      case when _note is not null and length(_note) > 0 then ' — "' || _note || '"' else '' end,
    'SYSTEM',
    'SYSTEM',
    'PUBLISHED',
    'ACTIVE',
    'NORMAL',
    now(),
    false,
    true,
    true,
    'SOCIAL_POST',
    new.id::text
  )
  returning id into _bulletin_id;

  -- Thread the bulletin id back into the kudos payload so the Social Lounge UI
  -- can show a "cross-posted to Bulletin Board" link.
  update social_posts
     set payload = jsonb_set(
           coalesce(payload, '{}'::jsonb),
           '{crossPostBulletinId}',
           to_jsonb(_bulletin_id::text),
           true
         )
   where id = new.id;

  return new;
exception
  -- Never block the original kudos insert on a cross-post failure. The post
  -- still lives in social_posts; admins can manually cross-post later.
  when others then
    return new;
end;
$$;

revoke all on function public.social_cross_post_kudos_to_bulletin() from public;

drop trigger if exists trg_social_cross_post_kudos_to_bulletin on social_posts;
create trigger trg_social_cross_post_kudos_to_bulletin
  after insert on social_posts
  for each row
  execute function public.social_cross_post_kudos_to_bulletin();


-- ─── 3. Auto-post engine: birthdays, anniversaries, welcome ──────────────────
-- Runs safely multiple times per day. For each (department × occasion × user)
-- combo, we check if a SYSTEM AUTO post already exists for today before
-- inserting. Returns the number of posts created.
create or replace function public.social_run_auto_posts()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  _rec        record;
  _room_id    uuid;
  _dedupe     boolean;
  _created    integer := 0;
  _today_mmdd text := to_char(current_date, 'MM-DD');
  _today      date := current_date;
begin
  -- ── BIRTHDAYS ────────────────────────────────────────────────
  for _rec in
    select e.id, e.name, e.department, e.org_id
      from employees e
      join social_config c
        on coalesce(c.org_id, '') = coalesce(e.org_id, '')
     where e.birth_date is not null
       and to_char(e.birth_date, 'MM-DD') = _today_mmdd
       and c.auto_post_birthdays = true
       and c.social_enabled = true
  loop
    select id into _room_id
      from social_rooms
     where department_id = _rec.department
       and type = 'LOBBY'
       and archived_at is null
     limit 1;

    if _room_id is null then continue; end if;

    -- Dedupe: already posted today?
    select exists (
      select 1 from social_posts
       where room_id = _room_id
         and kind = 'AUTO'
         and author_id = 'SYSTEM'
         and created_at::date = _today
         and payload->>'kind' = 'BIRTHDAY'
         and payload->>'subjectUserId' = _rec.id
    ) into _dedupe;

    if _dedupe then continue; end if;

    insert into social_posts (
      room_id, org_id, author_id, kind, body, payload
    ) values (
      _room_id, _rec.org_id, 'SYSTEM', 'AUTO',
      '🎂 Happy birthday, ' || _rec.name || '!',
      jsonb_build_object('kind', 'BIRTHDAY', 'subjectUserId', _rec.id)
    );
    _created := _created + 1;
  end loop;

  -- ── ANNIVERSARIES ────────────────────────────────────────────
  for _rec in
    select e.id, e.name, e.department, e.org_id, e.hire_date,
           (extract(year from age(_today, e.hire_date)))::int as years
      from employees e
      join social_config c
        on coalesce(c.org_id, '') = coalesce(e.org_id, '')
     where e.hire_date is not null
       and to_char(e.hire_date, 'MM-DD') = _today_mmdd
       and e.hire_date < _today               -- skip day-of-hire (welcome handles that)
       and c.auto_post_anniversaries = true
       and c.social_enabled = true
  loop
    if _rec.years < 1 then continue; end if;

    select id into _room_id
      from social_rooms
     where department_id = _rec.department
       and type = 'LOBBY'
       and archived_at is null
     limit 1;

    if _room_id is null then continue; end if;

    select exists (
      select 1 from social_posts
       where room_id = _room_id
         and kind = 'AUTO'
         and author_id = 'SYSTEM'
         and created_at::date = _today
         and payload->>'kind' = 'ANNIVERSARY'
         and payload->>'subjectUserId' = _rec.id
    ) into _dedupe;

    if _dedupe then continue; end if;

    insert into social_posts (
      room_id, org_id, author_id, kind, body, payload
    ) values (
      _room_id, _rec.org_id, 'SYSTEM', 'AUTO',
      '🎉 ' || _rec.name || ' is celebrating ' || _rec.years ||
        ' year' || case when _rec.years = 1 then '' else 's' end || ' with the team today!',
      jsonb_build_object('kind', 'ANNIVERSARY', 'subjectUserId', _rec.id, 'years', _rec.years)
    );
    _created := _created + 1;
  end loop;

  -- ── WELCOME (new hires, hired today) ─────────────────────────
  for _rec in
    select e.id, e.name, e.department, e.org_id
      from employees e
      join social_config c
        on coalesce(c.org_id, '') = coalesce(e.org_id, '')
     where e.hire_date = _today
       and c.auto_post_welcome = true
       and c.social_enabled = true
  loop
    select id into _room_id
      from social_rooms
     where department_id = _rec.department
       and type = 'LOBBY'
       and archived_at is null
     limit 1;

    if _room_id is null then continue; end if;

    select exists (
      select 1 from social_posts
       where room_id = _room_id
         and kind = 'AUTO'
         and author_id = 'SYSTEM'
         and created_at::date = _today
         and payload->>'kind' = 'WELCOME'
         and payload->>'subjectUserId' = _rec.id
    ) into _dedupe;

    if _dedupe then continue; end if;

    insert into social_posts (
      room_id, org_id, author_id, kind, body, payload
    ) values (
      _room_id, _rec.org_id, 'SYSTEM', 'AUTO',
      '👋 Everyone please welcome ' || _rec.name || ' to the ' || _rec.department || ' team!',
      jsonb_build_object('kind', 'WELCOME', 'subjectUserId', _rec.id)
    );
    _created := _created + 1;
  end loop;

  return _created;
end;
$$;

revoke all on function public.social_run_auto_posts() from public;
-- Executable via service-role (edge function). Not granted to authenticated.
