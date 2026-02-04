-- Migration: Create polls table
-- Description: Core table storing all poll information
-- Created: 2025-12-18

CREATE TABLE polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question TEXT NOT NULL CHECK (LENGTH(question) >= 10 AND LENGTH(question) <= 500),
  deadline TIMESTAMPTZ NOT NULL CHECK (deadline > NOW()),
  visibility_mode TEXT NOT NULL CHECK (visibility_mode IN ('hidden', 'live', 'creator-only')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed', 'deleted')),
  first_vote_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Metadata
  total_votes INT NOT NULL DEFAULT 0,
  shareable_link TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::TEXT,
  
  -- Audit
  closed_at TIMESTAMPTZ,
  closed_reason TEXT CHECK (closed_reason IN ('deadline_expired', 'manual_close', NULL))
);

-- Indexes for performance
CREATE INDEX idx_polls_creator ON polls(creator_id);
CREATE INDEX idx_polls_deadline ON polls(deadline) WHERE status = 'active';
CREATE INDEX idx_polls_shareable_link ON polls(shareable_link);
CREATE INDEX idx_polls_status ON polls(status);

-- Enable RLS
ALTER TABLE polls ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Anyone can view active polls"
  ON polls FOR SELECT
  USING (status != 'deleted');

CREATE POLICY "Authenticated users can create polls"
  ON polls FOR INSERT
  WITH CHECK (auth.uid() = creator_id AND auth.uid() IS NOT NULL);

CREATE POLICY "Poll creators can update their own polls"
  ON polls FOR UPDATE
  USING (auth.uid() = creator_id)
  WITH CHECK (
    -- Prevent deadline extension after first vote (Constitution Principle II)
    (first_vote_at IS NULL OR deadline = OLD.deadline)
    -- Prevent visibility mode change after first vote (Constitution Principle III)
    AND (first_vote_at IS NULL OR visibility_mode = OLD.visibility_mode)
    -- Allow status changes (close poll)
    AND status IN ('active', 'closed', 'deleted')
  );

CREATE POLICY "Poll creators can delete their own polls"
  ON polls FOR DELETE
  USING (auth.uid() = creator_id);
