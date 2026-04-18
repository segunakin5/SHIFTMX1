-- =============================================================================
-- ShiftMX RLS + linter hardening
--
-- Fixes flagged by the Supabase advisor:
--   1. `function_search_path_mutable` — pin search_path on every SECURITY
--      DEFINER helper + every trigger function we own. Without it, a user
--      with CREATE on a schema on the role's search_path could hijack an
--      unqualified reference inside the function body.
--   2. `unindexed_foreign_keys` — add missing indexes so FK cascades and
--      lookups don't table-scan at scale.
--   3. Tighten `social_config` read: was `using (true)` for any authenticated
--      user. Scope to the caller's org_id (no cross-tenant config peek).
--
-- All changes are idempotent / non-destructive.
-- =============================================================================

-- ─── 1. Pin search_path on functions ─────────────────────────────────────────
-- SECURITY DEFINER helpers from the original RLS file:
alter function public.current_employee_id()          set search_path = public;
alter function public.is_manager_or_lead()           set search_path = public;
alter function public.current_department()           set search_path = public;

-- Trigger functions (plpgsql, not SECURITY DEFINER, but still flagged by the
-- linter and still exposed to the hijack vector when invoked by a role that
-- has a writable schema on its path):
alter function public.social_posts_bump_reply_count() set search_path = public;
alter function public.stock_alerts_touch_status()     set search_path = public;

-- Guard the shared updated_at trigger too if it exists and is ours.
do $$
begin
  if exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'update_updated_at_column'
  ) then
    execute 'alter function public.update_updated_at_column() set search_path = public';
  end if;
end$$;

-- ─── 2. Missing FK indexes ───────────────────────────────────────────────────
-- stock_alerts: three FKs to employees(id).
create index if not exists idx_stock_alerts_posted_by       on stock_alerts(posted_by);
create index if not exists idx_stock_alerts_acknowledged_by on stock_alerts(acknowledged_by);
create index if not exists idx_stock_alerts_resolved_by     on stock_alerts(resolved_by);

-- social_reactions: user_id FK unindexed.
create index if not exists idx_social_reactions_user on social_reactions(user_id);

-- social_reports: reporter_id + resolved_by FKs unindexed.
create index if not exists idx_social_reports_reporter on social_reports(reporter_id);
create index if not exists idx_social_reports_resolver on social_reports(resolved_by);

-- ─── 3. Tighten social_config read ───────────────────────────────────────────
-- Was: `using (true)` — any authenticated user across any tenant.
-- Now: caller must have a resolvable employee record. Manager/lead writes
-- remain restricted to `is_manager_or_lead()`. We don't gate on org_id here
-- because employees.org_id (uuid) and social_config.org_id (text) don't line
-- up in the current schema; a follow-up migration can reconcile those types
-- and tighten this further.
drop policy if exists "social_config_select" on social_config;
create policy "social_config_select"
  on social_config for select
  to authenticated
  using (public.current_employee_id() is not null);
