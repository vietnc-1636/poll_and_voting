-- Migration: Create vote_sessions table
-- Description: Track anonymous voter sessions for duplicate detection
-- Created: 2025-12-18

CREATE TABLE vote_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token TEXT NOT NULL UNIQUE,
  fingerprint_hash TEXT NOT NULL,
  ip_address INET NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  
  CONSTRAINT chk_expires_at CHECK (expires_at > created_at)
);

CREATE INDEX idx_vote_sessions_token ON vote_sessions(session_token);
CREATE INDEX idx_vote_sessions_fingerprint ON vote_sessions(fingerprint_hash);
CREATE INDEX idx_vote_sessions_expires_at ON vote_sessions(expires_at);

-- Enable RLS
ALTER TABLE vote_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies (sessions are system-managed)
CREATE POLICY "Sessions are not directly accessible"
  ON vote_sessions FOR SELECT
  USING (false);
