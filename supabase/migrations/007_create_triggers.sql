-- Migration: Create database triggers
-- Description: Vote integrity triggers and poll metadata updates
-- Created: 2025-12-18

-- Prevent vote modification/deletion (Constitution Principle I)
CREATE FUNCTION prevent_vote_changes()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Votes cannot be modified or deleted after submission';
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_vote_updates
  BEFORE UPDATE ON votes
  FOR EACH ROW
  EXECUTE FUNCTION prevent_vote_changes();

CREATE TRIGGER prevent_vote_deletes
  BEFORE DELETE ON votes
  FOR EACH ROW
  EXECUTE FUNCTION prevent_vote_changes();

-- Update poll.first_vote_at when first vote is cast
CREATE FUNCTION set_poll_first_vote()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE polls
  SET first_vote_at = NOW()
  WHERE id = NEW.poll_id
  AND first_vote_at IS NULL;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_poll_first_vote
  AFTER INSERT ON votes
  FOR EACH ROW
  EXECUTE FUNCTION set_poll_first_vote();

-- Increment poll.total_votes counter
CREATE FUNCTION increment_poll_vote_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE polls
  SET total_votes = total_votes + 1
  WHERE id = NEW.poll_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_poll_vote_count
  AFTER INSERT ON votes
  FOR EACH ROW
  EXECUTE FUNCTION increment_poll_vote_count();

-- Validate poll has 2-10 choices
CREATE FUNCTION validate_poll_choices_count()
RETURNS TRIGGER AS $$
DECLARE
  choice_count INT;
BEGIN
  SELECT COUNT(*) INTO choice_count
  FROM choices
  WHERE poll_id = NEW.poll_id;
  
  IF choice_count < 2 THEN
    RAISE EXCEPTION 'Poll must have at least 2 choices';
  END IF;
  
  IF choice_count > 10 THEN
    RAISE EXCEPTION 'Poll cannot have more than 10 choices';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER validate_choices_count
  AFTER INSERT OR UPDATE ON choices
  FOR EACH ROW
  EXECUTE FUNCTION validate_poll_choices_count();
