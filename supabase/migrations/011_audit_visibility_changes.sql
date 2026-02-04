-- Migration 011: Audit Visibility Changes
-- Purpose: Track changes to poll visibility_mode for audit trail
-- Dependencies: 002_create_polls.sql

-- Create audit log table for visibility changes
CREATE TABLE IF NOT EXISTS poll_visibility_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    poll_id UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    old_visibility_mode visibility_mode,
    new_visibility_mode visibility_mode NOT NULL,
    changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    changed_at TIMESTAMPTZ DEFAULT NOW(),
    reason TEXT,
    
    CONSTRAINT valid_visibility_change CHECK (old_visibility_mode IS NULL OR old_visibility_mode != new_visibility_mode)
);

-- Create index for efficient querying
CREATE INDEX idx_poll_visibility_audit_poll_id ON poll_visibility_audit(poll_id);
CREATE INDEX idx_poll_visibility_audit_changed_at ON poll_visibility_audit(changed_at DESC);

-- Create trigger function to log visibility changes
CREATE OR REPLACE FUNCTION log_visibility_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Only log if visibility_mode actually changed
    IF (TG_OP = 'INSERT') THEN
        -- Log initial visibility mode on poll creation
        INSERT INTO poll_visibility_audit (
            poll_id,
            old_visibility_mode,
            new_visibility_mode,
            changed_by,
            reason
        ) VALUES (
            NEW.id,
            NULL,
            NEW.visibility_mode,
            NEW.creator_id,
            'Poll created'
        );
    ELSIF (TG_OP = 'UPDATE' AND OLD.visibility_mode IS DISTINCT FROM NEW.visibility_mode) THEN
        -- Log visibility mode change
        INSERT INTO poll_visibility_audit (
            poll_id,
            old_visibility_mode,
            new_visibility_mode,
            changed_by,
            reason
        ) VALUES (
            NEW.id,
            OLD.visibility_mode,
            NEW.visibility_mode,
            auth.uid(),
            'Visibility mode updated'
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger to polls table
DROP TRIGGER IF EXISTS audit_visibility_changes ON polls;
CREATE TRIGGER audit_visibility_changes
    AFTER INSERT OR UPDATE OF visibility_mode ON polls
    FOR EACH ROW
    EXECUTE FUNCTION log_visibility_change();

-- RLS Policies for audit log
ALTER TABLE poll_visibility_audit ENABLE ROW LEVEL SECURITY;

-- Poll creators can view audit log for their polls
CREATE POLICY "Poll creators can view visibility audit"
    ON poll_visibility_audit
    FOR SELECT
    USING (
        poll_id IN (
            SELECT id FROM polls WHERE creator_id = auth.uid()
        )
    );

-- Only system can insert audit records (handled by trigger)
-- No direct INSERT policy needed as trigger runs with SECURITY DEFINER

-- Add comment for documentation
COMMENT ON TABLE poll_visibility_audit IS 'Audit trail for poll visibility mode changes';
COMMENT ON COLUMN poll_visibility_audit.old_visibility_mode IS 'Previous visibility mode (NULL for initial creation)';
COMMENT ON COLUMN poll_visibility_audit.new_visibility_mode IS 'New visibility mode after change';
COMMENT ON COLUMN poll_visibility_audit.changed_by IS 'User who made the change';
COMMENT ON COLUMN poll_visibility_audit.reason IS 'Reason for the change';
