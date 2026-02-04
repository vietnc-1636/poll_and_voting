-- Migration: Create votes table
-- Description: Individual vote records with immutability constraints
-- Created: 2025-12-18

CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  choice_id UUID NOT NULL REFERENCES choices(id) ON DELETE CASCADE,
  voter_identifier TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Vote metadata
  ip_address INET,
  user_agent TEXT,
  
  -- One vote per identifier per poll (Constitution Principle I)
  UNIQUE(poll_id, voter_identifier)
);

-- Indexes for performance
CREATE INDEX idx_votes_poll ON votes(poll_id);
CREATE INDEX idx_votes_choice ON votes(choice_id);
CREATE INDEX idx_votes_identifier ON votes(voter_identifier);
CREATE INDEX idx_votes_created_at ON votes(created_at);

-- Enable RLS
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Votes visible based on poll visibility mode"
  ON votes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM polls p
      WHERE p.id = votes.poll_id
      AND (
        (p.visibility_mode = 'creator-only' AND p.creator_id = auth.uid())
        OR (p.visibility_mode = 'hidden' AND NOW() > p.deadline)
        OR p.visibility_mode = 'live'
      )
    )
  );

CREATE POLICY "Anyone can vote if poll is active and not expired"
  ON votes FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM polls p
      WHERE p.id = votes.poll_id
      AND p.status = 'active'
      AND NOW() < p.deadline
    )
  );
