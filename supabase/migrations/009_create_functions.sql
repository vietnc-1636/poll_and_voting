-- Migration: Create database functions
-- Description: Helper functions for poll results and voter eligibility
-- Created: 2025-12-18

-- Get poll results with visibility enforcement
CREATE FUNCTION get_poll_results(poll_id UUID)
RETURNS TABLE (
  choice_id UUID,
  choice_text TEXT,
  vote_count BIGINT,
  percentage NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    pra.choice_id,
    pra.choice_text,
    pra.vote_count,
    pra.percentage
  FROM poll_results_aggregated pra
  JOIN polls p ON p.id = pra.poll_id
  WHERE pra.poll_id = get_poll_results.poll_id
  AND (
    (p.creator_id = auth.uid())
    OR (p.visibility_mode = 'hidden' AND NOW() > p.deadline)
    OR (p.visibility_mode = 'live')
  )
  ORDER BY pra.choice_position;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check voter eligibility
CREATE FUNCTION check_voter_eligibility(
  poll_id UUID,
  voter_identifier TEXT
)
RETURNS TABLE (
  can_vote BOOLEAN,
  reason TEXT
) AS $$
DECLARE
  poll_record polls%ROWTYPE;
  existing_vote_count INT;
BEGIN
  SELECT * INTO poll_record
  FROM polls
  WHERE id = check_voter_eligibility.poll_id;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'Poll not found';
    RETURN;
  END IF;
  
  IF poll_record.status != 'active' THEN
    RETURN QUERY SELECT false, 'Poll is not active';
    RETURN;
  END IF;
  
  IF NOW() > poll_record.deadline THEN
    RETURN QUERY SELECT false, 'Poll deadline has passed';
    RETURN;
  END IF;
  
  SELECT COUNT(*) INTO existing_vote_count
  FROM votes
  WHERE votes.poll_id = check_voter_eligibility.poll_id
  AND votes.voter_identifier = check_voter_eligibility.voter_identifier;
  
  IF existing_vote_count > 0 THEN
    RETURN QUERY SELECT false, 'You have already voted on this poll';
    RETURN;
  END IF;
  
  RETURN QUERY SELECT true, 'Eligible to vote';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Close expired polls
CREATE FUNCTION close_expired_polls()
RETURNS INT AS $$
DECLARE
  closed_count INT;
BEGIN
  UPDATE polls
  SET
    status = 'closed',
    closed_at = NOW(),
    closed_reason = 'deadline_expired'
  WHERE status = 'active'
  AND deadline < NOW();
  
  GET DIAGNOSTICS closed_count = ROW_COUNT;
  RETURN closed_count;
END;
$$ LANGUAGE plpgsql;
