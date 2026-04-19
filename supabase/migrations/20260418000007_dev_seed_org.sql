-- =============================================================================
-- Dev seed (part 2) — create the dev org and link all seeded rows to it.
-- Required because multi_tenancy migration replaced the employees select
-- policy with one that filters by org_id — rows with org_id = NULL are
-- invisible to everyone, so Thompson only saw his own row via the
-- _self policy.
-- =============================================================================

do $$
declare
  _org_id uuid;
begin
  -- Idempotent: reuse existing Radiology Dev org if present.
  select id into _org_id from organizations where slug = 'radiology-dev';

  if _org_id is null then
    _org_id := gen_random_uuid();
    insert into organizations (id, name, slug, plan, max_members, owner_id)
    values (_org_id, 'Radiology Dev', 'radiology-dev', 'enterprise', 100, 'mgr-01');
  end if;

  -- Link every seeded employee to the dev org.
  update employees set org_id = _org_id where org_id is null;

  -- Link other tenant-scoped rows we seeded.
  update shifts            set org_id = _org_id where org_id is null;
  update trade_requests    set org_id = _org_id where org_id is null;
  update time_off_requests set org_id = _org_id where org_id is null;
  update notifications     set org_id = _org_id where org_id is null;
  update swap_config       set org_id = _org_id where org_id is null;
end $$;
