-- =============================================================================
-- Migration: Fix signup flow — RLS policies & member-limit trigger
-- =============================================================================
-- Problems during signup:
--   1. INSERT blocked: "employees_insert_manager" requires is_manager_or_lead()
--      but the user has no employee record yet.
--   2. SELECT blocked: "employees_select_org" requires org_id = current_org_id()
--      but the new user has org_id = NULL (not yet assigned to any org).
--   3. check_member_limit trigger crashes when org_id IS NULL.
--
-- Fixes:
--   A. "employees_insert_self" — lets a user insert their OWN employee record.
--   B. "employees_select_self" — lets a user read their OWN employee record.
--   C. check_member_limit() — skips the limit check when org_id IS NULL.
-- =============================================================================

-- A. Allow self-insert (signup creates own employee profile)
create policy "employees_insert_self"
  on employees for insert
  to authenticated
  with check (auth_user_id = auth.uid());

-- B. Allow self-select (fetch own profile before org assignment)
create policy "employees_select_self"
  on employees for select
  to authenticated
  using (auth_user_id = auth.uid());

-- C. Fix member-limit trigger to skip check when org_id is null
create or replace function check_member_limit() returns trigger as $$
declare
  org_max integer;
  current_count integer;
begin
  -- New signups have no org yet — skip the limit check
  if new.org_id is null then
    return new;
  end if;

  select max_members into org_max
    from organizations where id = new.org_id;

  select count(*) into current_count
    from employees where org_id = new.org_id;

  if current_count >= org_max then
    raise exception 'Organization has reached its member limit (% members)', org_max;
  end if;

  return new;
end;
$$ language plpgsql;
