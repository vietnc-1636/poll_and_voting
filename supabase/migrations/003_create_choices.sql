-- Migration: Create choices table
-- Description: Poll answer options
-- Created: 2025-12-18

CREATE TABLE choices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  text TEXT NOT NULL CHECK (LENGTH(text) >= 1 AND LENGTH(text) <= 200),
  position INT NOT NULL CHECK (position >= 1 AND position <= 10),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Ensure unique position within poll
  UNIQUE(poll_id, position)
);

-- Index for fast choice lookups by poll
CREATE INDEX idx_choices_poll ON choices(poll_id);

-- Enable RLS
ALTER TABLE choices ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Anyone can view choices for visible polls"
  ON choices FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM polls p
      WHERE p.id = choices.poll_id
      AND p.status != 'deleted'
    )
  );

CREATE POLICY "Poll creators can insert choices when creating poll"
  ON choices FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM polls p
      WHERE p.id = choices.poll_id
      AND p.creator_id = auth.uid()
      AND p.first_vote_at IS NULL
    )
  );

CREATE POLICY "Poll creators cannot modify choices after first vote"
  ON choices FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM polls p
      WHERE p.id = choices.poll_id
      AND p.creator_id = auth.uid()
      AND p.first_vote_at IS NULL
    )
  );
