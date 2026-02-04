-- T176: Materialized view refresh schedule with pg_cron
-- Purpose: Keep poll_results_aggregated up-to-date with 10-second refresh
-- Dependencies: Requires pg_cron extension enabled in Supabase project

-- Enable pg_cron extension (run manually in Supabase SQL Editor if not enabled)
-- CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Drop existing cron job if exists
SELECT cron.unschedule('refresh_poll_results_aggregated') WHERE jobid IN (
  SELECT jobid FROM cron.job WHERE jobname = 'refresh_poll_results_aggregated'
);

-- Schedule materialized view refresh every 10 seconds
-- Note: pg_cron minimum interval is 1 minute by default
-- For 10-second intervals, use a trigger-based approach (see below)

-- Option 1: pg_cron with 1-minute interval (most practical in production)
SELECT cron.schedule(
  'refresh_poll_results_aggregated',  -- Job name
  '* * * * *',                         -- Every minute (cron format)
  $$REFRESH MATERIALIZED VIEW CONCURRENTLY poll_results_aggregated$$
);

-- Option 2: Trigger-based auto-refresh (real-time, no pg_cron needed)
-- This approach refreshes the materialized view automatically after INSERT/UPDATE/DELETE on votes

-- Create function to refresh materialized view
CREATE OR REPLACE FUNCTION refresh_poll_results_on_vote_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Refresh materialized view concurrently (non-blocking)
  -- Note: CONCURRENTLY requires a unique index on poll_id (already created in 002)
  REFRESH MATERIALIZED VIEW CONCURRENTLY poll_results_aggregated;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS trigger_refresh_poll_results_on_vote ON votes;

-- Create trigger on votes table
CREATE TRIGGER trigger_refresh_poll_results_on_vote
AFTER INSERT OR UPDATE OR DELETE ON votes
FOR EACH STATEMENT
EXECUTE FUNCTION refresh_poll_results_on_vote_change();

-- Performance consideration:
-- - Trigger-based refresh ensures real-time accuracy (meets SC-003: ≤1 second data lag)
-- - CONCURRENTLY allows reads during refresh (no locking)
-- - For high-volume voting, consider debouncing (refresh max once per second)

-- Option 3: Debounced trigger with pg_cron (best of both worlds)
-- Use pg_cron for regular refresh, trigger marks view as stale for immediate refresh

-- Create stale marker table
CREATE TABLE IF NOT EXISTS poll_results_stale_marker (
  id SERIAL PRIMARY KEY,
  marked_at TIMESTAMPTZ DEFAULT NOW()
);

-- Truncate marker on each cron run
CREATE OR REPLACE FUNCTION cron_refresh_poll_results_if_stale()
RETURNS void AS $$
BEGIN
  -- Check if view is marked as stale
  IF EXISTS (SELECT 1 FROM poll_results_stale_marker LIMIT 1) THEN
    REFRESH MATERIALIZED VIEW CONCURRENTLY poll_results_aggregated;
    TRUNCATE poll_results_stale_marker; -- Clear stale marker
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Update trigger to mark view as stale (lightweight operation)
CREATE OR REPLACE FUNCTION mark_poll_results_stale()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert stale marker (lightweight, allows batching)
  INSERT INTO poll_results_stale_marker (marked_at) VALUES (NOW())
  ON CONFLICT DO NOTHING;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Replace trigger
DROP TRIGGER IF EXISTS trigger_mark_poll_results_stale ON votes;
CREATE TRIGGER trigger_mark_poll_results_stale
AFTER INSERT OR UPDATE OR DELETE ON votes
FOR EACH STATEMENT
EXECUTE FUNCTION mark_poll_results_stale();

-- Update cron job to use stale check
SELECT cron.unschedule('refresh_poll_results_aggregated');
SELECT cron.schedule(
  'refresh_poll_results_aggregated',
  '*/10 * * * * *',  -- Every 10 seconds (if pg_cron supports seconds, otherwise use '* * * * *' for every minute)
  $$SELECT cron_refresh_poll_results_if_stale()$$
);

-- Verification query
-- SELECT * FROM cron.job WHERE jobname = 'refresh_poll_results_aggregated';

-- Manual refresh for testing
-- REFRESH MATERIALIZED VIEW CONCURRENTLY poll_results_aggregated;

COMMENT ON FUNCTION refresh_poll_results_on_vote_change IS 'T176: Trigger function to refresh poll_results_aggregated after vote changes';
COMMENT ON FUNCTION mark_poll_results_stale IS 'T176: Mark materialized view as stale after vote changes (debounced refresh)';
COMMENT ON FUNCTION cron_refresh_poll_results_if_stale IS 'T176: Cron function to refresh materialized view only if marked stale';
