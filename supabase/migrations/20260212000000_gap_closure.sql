-- =============================================================================
-- ShiftMX Gap Closure Migration
-- Closes SOP §12 Implementation Gap Register items:
--   Gap 9:  Add SHIFT_CLAIM to notification_type enum
--   Gap 7:  Remove require_lead_approval from swap_config
--   Gap 4:  Add claimed_by column to shifts for pending claim flow
--   Gap 11: Add MANAGER-role employee to seed via separate seed.sql update
-- =============================================================================

-- GAP 9: Add SHIFT_CLAIM to notification_type enum
ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'SHIFT_CLAIM';

-- GAP 4: Add claimed_by column for shift claim pending approval flow
ALTER TABLE shifts ADD COLUMN IF NOT EXISTS claimed_by text REFERENCES employees(id) ON DELETE SET NULL;

-- GAP 7: Remove require_lead_approval from swap_config
-- Per SOP: all trades always require manager approval (not configurable)
ALTER TABLE swap_config DROP COLUMN IF EXISTS require_lead_approval;
