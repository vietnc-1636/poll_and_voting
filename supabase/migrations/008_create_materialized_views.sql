-- Migration: Create materialized views
-- Description: Pre-computed vote counts for performance
-- Created: 2025-12-18

CREATE MATERIALIZED VIEW poll_results_aggregated AS
SELECT
  v.poll_id,
  v.choice_id,
  c.text AS choice_text,
  c.position AS choice_position,
  COUNT(*) AS vote_count,
  ROUND(
    COUNT(*) * 100.0 / NULLIF(SUM(COUNT(*)) OVER (PARTITION BY v.poll_id), 0),
    1
  ) AS percentage
FROM votes v
JOIN choices c ON c.id = v.choice_id
GROUP BY v.poll_id, v.choice_id, c.text, c.position
ORDER BY v.poll_id, c.position;

-- Index for fast lookups
CREATE UNIQUE INDEX idx_poll_results_poll_choice ON poll_results_aggregated(poll_id, choice_id);

-- Function to refresh results
CREATE FUNCTION refresh_poll_results()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY poll_results_aggregated;
END;
$$ LANGUAGE plpgsql;
