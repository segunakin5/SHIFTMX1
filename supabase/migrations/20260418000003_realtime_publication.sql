-- =============================================================================
-- ShiftMX Realtime wiring
--
-- Adds our new social + stock alert tables to the `supabase_realtime`
-- publication so the Supabase Realtime server streams row changes to clients.
--
-- Important: clients STILL see only rows that pass RLS. Realtime re-evaluates
-- policies per subscriber, so managers can't "listen" to rooms they aren't
-- members of even when subscribed. This is the intended defense-in-depth:
-- RLS is the gate, the publication just decides what wire traffic is eligible.
--
-- REPLICA IDENTITY FULL is set where we need the OLD row on DELETE (e.g. a
-- reaction removal needs the user_id/emoji pre-delete so clients can patch
-- local state). Defaults use just the PK, which loses that detail.
-- =============================================================================

-- Ensure the publication exists (Supabase hosts seed this; self-hosted may not).
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end$$;

-- Add tables to the publication (idempotent via exception catch).
do $$
begin
  begin alter publication supabase_realtime add table social_posts;      exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table social_reactions;  exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table social_memberships; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table stock_alerts;      exception when duplicate_object then null; end;
end$$;

-- Need full OLD row on DELETE so clients can remove the exact reaction / post.
alter table social_reactions   replica identity full;
alter table social_memberships replica identity full;
-- social_posts uses soft-delete (deleted_at) so PK identity is enough.
-- stock_alerts is append/update-only in normal flow; manager hard-delete is rare.
