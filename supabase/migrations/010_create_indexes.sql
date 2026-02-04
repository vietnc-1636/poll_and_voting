-- Migration: Create performance indexes
-- Description: Additional indexes for query optimization
-- Created: 2025-12-18

-- Indexes already created in table definitions:
-- - idx_user_profiles_id (user_profiles)
-- - idx_polls_creator, idx_polls_deadline, idx_polls_shareable_link, idx_polls_status (polls)
-- - idx_choices_poll (choices)
-- - idx_votes_poll, idx_votes_choice, idx_votes_identifier, idx_votes_created_at (votes)
-- - idx_vote_sessions_token, idx_vote_sessions_fingerprint, idx_vote_sessions_expires_at (vote_sessions)

-- Additional composite indexes for common query patterns
CREATE INDEX idx_polls_creator_status ON polls(creator_id, status);
CREATE INDEX idx_votes_poll_created ON votes(poll_id, created_at DESC);

-- This migration serves as documentation that all necessary indexes
-- have been created for optimal query performance
