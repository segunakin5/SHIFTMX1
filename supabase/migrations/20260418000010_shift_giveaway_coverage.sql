-- =============================================================================
-- ShiftMX — Shift Give-Away & Partial-Coverage columns
-- =============================================================================
-- Adds the PickX coverage metadata that has been in the TypeScript `Shift` type
-- since governance expansion but was never persisted server-side. Required so
-- that right-click "Give Away" submissions survive reload and surface in the
-- PickX Give-Away tab for other users.
-- =============================================================================

-- ─── Enums ────────────────────────────────────────────────────────────────────

do $$ begin
  create type coverage_kind as enum ('FULL', 'PARTIAL_LATE', 'PARTIAL_EARLY', 'GIVEAWAY', 'EMERGENCY');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type shift_approval_status as enum ('PENDING', 'APPROVED', 'DENIED');
exception
  when duplicate_object then null;
end $$;

-- ─── Columns ──────────────────────────────────────────────────────────────────

alter table shifts
  add column if not exists coverage_kind      coverage_kind not null default 'FULL',
  add column if not exists give_away_by       text references employees(id) on delete set null,
  add column if not exists give_away_reason   text,
  add column if not exists partial_start_time time,
  add column if not exists partial_end_time   time,
  add column if not exists approval_status    shift_approval_status;

-- ─── Helpful indexes for PickX queries ───────────────────────────────────────

create index if not exists idx_shifts_coverage_kind on shifts(coverage_kind)
  where coverage_kind <> 'FULL';

create index if not exists idx_shifts_give_away_by on shifts(give_away_by)
  where give_away_by is not null;

create index if not exists idx_shifts_approval_status on shifts(approval_status)
  where approval_status is not null;
