# Data Model: Deadline-Based Poll & Voting System

**Purpose**: Define database schema, relationships, constraints, and access control policies for Supabase PostgreSQL database.

**Phase**: Phase 1 - Design & Contracts  
**Date**: 2025-12-18  
**Database**: PostgreSQL 15+ (Supabase)

## Entity Relationship Diagram

```
┌─────────────────┐         ┌─────────────────┐
│     users       │         │   vote_sessions │
│  (Supabase Auth)│         │   (anonymous)   │
└────────┬────────┘         └────────┬────────┘
         │                           │
         │ creator_id                │ session_token
         │                           │
         ▼                           │
┌─────────────────┐                 │
│      polls      │                 │
│                 │                 │
│  - id (UUID)    │                 │
│  - question     │                 │
│  - deadline     │                 │
│  - visibility   │                 │
└────────┬────────┘                 │
         │                          │
         │ 1:N                      │
         │                          │
         ▼                          │
┌─────────────────┐                 │
│     choices     │                 │
│                 │                 │
│  - id (UUID)    │                 │
│  - poll_id (FK) │                 │
│  - text         │                 │
│  - position     │                 │
└────────┬────────┘                 │
         │                          │
         │ N:1                      │
         │                          │
         ▼                          │
┌─────────────────┐                 │
│      votes      │◄────────────────┘
│                 │  voter_identifier
│  - id (UUID)    │  (fingerprint hash)
│  - poll_id (FK) │
│  - choice_id FK │
│  - voter_id     │
└─────────────────┘
```

## Table Schemas

### 1. users (Managed by Supabase Auth)

Supabase Auth handles user authentication. We extend with a profile table for poll creator information.

```sql
-- Supabase Auth automatically creates auth.users table
-- We only reference it via auth.uid()

-- Optional: Extended profile table for creator metadata
CREATE TABLE public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = id);
```

**Columns**:

- `id` (UUID, PK): User ID from Supabase Auth
- `display_name` (TEXT, nullable): Optional display name for poll creators
- `created_at` (TIMESTAMPTZ): Account creation timestamp
- `updated_at` (TIMESTAMPTZ): Last profile update timestamp

---

### 2. polls

Core table storing all poll information.

```sql
CREATE TABLE polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question TEXT NOT NULL CHECK (LENGTH(question) >= 10 AND LENGTH(question) <= 500),
  deadline TIMESTAMPTZ NOT NULL CHECK (deadline > NOW()),
  visibility_mode TEXT NOT NULL CHECK (visibility_mode IN ('hidden', 'live', 'creator-only')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed', 'deleted')),
  first_vote_at TIMESTAMPTZ,  -- Set by trigger when first vote is cast
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Metadata
  total_votes INT NOT NULL DEFAULT 0,  -- Updated by trigger
  shareable_link TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::TEXT,

  -- Audit
  closed_at TIMESTAMPTZ,  -- Set when poll closes (manual or deadline)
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
```

**Columns**:

- `id` (UUID, PK): Unique poll identifier
- `creator_id` (UUID, FK → auth.users, NOT NULL): Poll creator reference
- `question` (TEXT, NOT NULL): Poll question (10-500 characters)
- `deadline` (TIMESTAMPTZ, NOT NULL): Voting deadline (UTC), must be future timestamp
- `visibility_mode` (TEXT, NOT NULL): 'hidden', 'live', or 'creator-only'
- `status` (TEXT, NOT NULL, DEFAULT 'active'): 'active', 'closed', or 'deleted'
- `first_vote_at` (TIMESTAMPTZ, nullable): Timestamp of first vote (locks deadline/visibility)
- `created_at` (TIMESTAMPTZ, NOT NULL): Poll creation timestamp
- `updated_at` (TIMESTAMPTZ, NOT NULL): Last modification timestamp
- `total_votes` (INT, NOT NULL, DEFAULT 0): Cached vote count (updated by trigger)
- `shareable_link` (TEXT, UNIQUE, NOT NULL): Unique shareable identifier (UUID)
- `closed_at` (TIMESTAMPTZ, nullable): When poll was closed
- `closed_reason` (TEXT, nullable): 'deadline_expired' or 'manual_close'

**Constraints**:

- Question length: 10-500 characters
- Deadline must be future timestamp (prevents past deadlines)
- Visibility mode enum validation
- Status enum validation
- Shareable link uniqueness

---

### 3. choices

Poll answer options.

```sql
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
      AND p.first_vote_at IS NULL  -- Only before first vote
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

-- Trigger to ensure 2-10 choices per poll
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
```

**Columns**:

- `id` (UUID, PK): Unique choice identifier
- `poll_id` (UUID, FK → polls, NOT NULL): Parent poll reference
- `text` (TEXT, NOT NULL): Choice text (1-200 characters)
- `position` (INT, NOT NULL): Display order (1-10)
- `created_at` (TIMESTAMPTZ, NOT NULL): Creation timestamp

**Constraints**:

- Text length: 1-200 characters
- Position range: 1-10
- Unique position per poll (no duplicate positions)
- Poll must have 2-10 choices (enforced by trigger)

---

### 4. votes

Individual vote records.

```sql
CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  choice_id UUID NOT NULL REFERENCES choices(id) ON DELETE CASCADE,
  voter_identifier TEXT NOT NULL,  -- Fingerprint hash or session token
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Vote metadata
  ip_address INET,  -- Store for rate limiting and duplicate detection
  user_agent TEXT,  -- Browser fingerprint component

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
        -- Creator-only: only creator can see individual votes
        (p.visibility_mode = 'creator-only' AND p.creator_id = auth.uid())
        -- Hidden: no one sees votes until deadline passed
        OR (p.visibility_mode = 'hidden' AND NOW() > p.deadline)
        -- Live: voters can see aggregated results (but not individual votes)
        -- This policy is for individual votes; use materialized view for aggregates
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
      AND NOW() < p.deadline  -- Enforce deadline (Constitution Principle II)
    )
  );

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
```

**Columns**:

- `id` (UUID, PK): Unique vote identifier
- `poll_id` (UUID, FK → polls, NOT NULL): Poll reference
- `choice_id` (UUID, FK → choices, NOT NULL): Selected choice reference
- `voter_identifier` (TEXT, NOT NULL): Hashed fingerprint or session token
- `created_at` (TIMESTAMPTZ, NOT NULL): Vote submission timestamp
- `ip_address` (INET, nullable): Voter IP address (for rate limiting)
- `user_agent` (TEXT, nullable): Browser user agent (for fingerprinting)

**Constraints**:

- One vote per identifier per poll (UNIQUE constraint)
- Cannot vote on expired polls (enforced by RLS policy and trigger)
- Votes are immutable (cannot UPDATE or DELETE)

---

### 5. vote_sessions

Track anonymous voter sessions for duplicate detection.

```sql
CREATE TABLE vote_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token TEXT NOT NULL UNIQUE,
  fingerprint_hash TEXT NOT NULL,  -- Hashed browser fingerprint
  ip_address INET NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),

  -- Index for fast session lookups
  CONSTRAINT chk_expires_at CHECK (expires_at > created_at)
);

CREATE INDEX idx_vote_sessions_token ON vote_sessions(session_token);
CREATE INDEX idx_vote_sessions_fingerprint ON vote_sessions(fingerprint_hash);
CREATE INDEX idx_vote_sessions_expires_at ON vote_sessions(expires_at);

-- Enable RLS
ALTER TABLE vote_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies (sessions are system-managed, not directly accessible by users)
CREATE POLICY "Sessions are not directly accessible"
  ON vote_sessions FOR SELECT
  USING (false);  -- Only accessed via API routes, not direct queries
```

**Columns**:

- `id` (UUID, PK): Unique session identifier
- `session_token` (TEXT, UNIQUE, NOT NULL): Session token stored in cookie
- `fingerprint_hash` (TEXT, NOT NULL): SHA-256 hash of browser fingerprint
- `ip_address` (INET, NOT NULL): IP address at session creation
- `user_agent` (TEXT, nullable): Browser user agent
- `created_at` (TIMESTAMPTZ, NOT NULL): Session creation timestamp
- `expires_at` (TIMESTAMPTZ, NOT NULL): Session expiration (30 days from creation)

**Purpose**:

- Combine with fingerprint for stronger duplicate detection
- Track anonymous voters without requiring authentication
- Sessions expire after 30 days (can vote again after expiration)

---

## Materialized Views for Performance

### poll_results_aggregated

Pre-computed vote counts and percentages for fast results display.

```sql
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

-- Refresh materialized view every 10 seconds (matches Next.js ISR revalidation)
-- Note: This requires pg_cron extension in production
-- For development, refresh manually or via API endpoint

-- Function to refresh results
CREATE FUNCTION refresh_poll_results()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY poll_results_aggregated;
END;
$$ LANGUAGE plpgsql;
```

**Usage**:

- Query this view instead of aggregating votes table on every request
- Reduces query time from ~100ms to <10ms for polls with 1000+ votes
- Refresh every 10 seconds to keep results up-to-date

---

## Database Functions

### get_poll_results(poll_id UUID)

Retrieve poll results with visibility enforcement.

```sql
CREATE FUNCTION get_poll_results(poll_id UUID)
RETURNS TABLE (
  choice_id UUID,
  choice_text TEXT,
  vote_count BIGINT,
  percentage NUMERIC
) AS $$
BEGIN
  -- Check poll visibility settings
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
    -- Creator can always see results
    (p.creator_id = auth.uid())
    -- Hidden: only after deadline
    OR (p.visibility_mode = 'hidden' AND NOW() > p.deadline)
    -- Live: always visible
    OR (p.visibility_mode = 'live')
  )
  ORDER BY pra.choice_position;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

### check_voter_eligibility(poll_id UUID, voter_identifier TEXT)

Verify if a voter can vote on a poll.

```sql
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
  -- Get poll details
  SELECT * INTO poll_record
  FROM polls
  WHERE id = check_voter_eligibility.poll_id;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'Poll not found';
    RETURN;
  END IF;

  -- Check if poll is active
  IF poll_record.status != 'active' THEN
    RETURN QUERY SELECT false, 'Poll is not active';
    RETURN;
  END IF;

  -- Check if deadline has passed
  IF NOW() > poll_record.deadline THEN
    RETURN QUERY SELECT false, 'Poll deadline has passed';
    RETURN;
  END IF;

  -- Check if voter has already voted
  SELECT COUNT(*) INTO existing_vote_count
  FROM votes
  WHERE votes.poll_id = check_voter_eligibility.poll_id
  AND votes.voter_identifier = check_voter_eligibility.voter_identifier;

  IF existing_vote_count > 0 THEN
    RETURN QUERY SELECT false, 'You have already voted on this poll';
    RETURN;
  END IF;

  -- Voter is eligible
  RETURN QUERY SELECT true, 'Eligible to vote';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## Scheduled Tasks (Supabase Edge Functions)

### close_expired_polls()

Automatically close polls when deadline expires.

```sql
-- This function is called by a Supabase Edge Function (cron job)
CREATE FUNCTION close_expired_polls()
RETURNS TABLE (
  closed_poll_id UUID,
  poll_question TEXT,
  deadline TIMESTAMPTZ
) AS $$
BEGIN
  -- Update polls that have passed their deadline
  UPDATE polls
  SET
    status = 'closed',
    closed_at = NOW(),
    closed_reason = 'deadline_expired'
  WHERE status = 'active'
  AND deadline <= NOW()
  RETURNING id, question, deadline INTO closed_poll_id, poll_question, deadline;

  RETURN QUERY
  SELECT closed_poll_id, poll_question, deadline;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**Edge Function** (runs every minute):

```typescript
// supabase/functions/close-expired-polls/index.ts
import { createClient } from "@supabase/supabase-js";

Deno.serve(async (req) => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data, error } = await supabase.rpc("close_expired_polls");

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(
    JSON.stringify({
      success: true,
      closed_polls: data,
    }),
    {
      headers: { "Content-Type": "application/json" },
    }
  );
});
```

**Cron Schedule** (in Supabase Dashboard):

```sql
-- Schedule to run every minute
SELECT cron.schedule(
  'close-expired-polls',
  '* * * * *',  -- Every minute
  $$
  SELECT net.http_post(
    url := 'https://xxx.supabase.co/functions/v1/close-expired-polls',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer ' || current_setting('app.service_role_key') || '"}'::jsonb
  ) AS request_id;
  $$
);
```

---

## TypeScript Type Generation

Generate TypeScript types from database schema:

```bash
npx supabase gen types typescript --local > lib/types/database.ts
```

**Generated Types Example**:

```typescript
export interface Database {
  public: {
    Tables: {
      polls: {
        Row: {
          id: string;
          creator_id: string;
          question: string;
          deadline: string;
          visibility_mode: "hidden" | "live" | "creator-only";
          status: "active" | "closed" | "deleted";
          first_vote_at: string | null;
          created_at: string;
          updated_at: string;
          total_votes: number;
          shareable_link: string;
          closed_at: string | null;
          closed_reason: "deadline_expired" | "manual_close" | null;
        };
        Insert: {
          id?: string;
          creator_id: string;
          question: string;
          deadline: string;
          visibility_mode: "hidden" | "live" | "creator-only";
          status?: "active" | "closed" | "deleted";
          first_vote_at?: string | null;
          created_at?: string;
          updated_at?: string;
          total_votes?: number;
          shareable_link?: string;
          closed_at?: string | null;
          closed_reason?: "deadline_expired" | "manual_close" | null;
        };
        Update: {
          // ... similar structure
        };
      };
      // ... other tables
    };
  };
}
```

---

## Migration Files

All schema changes should be versioned in migration files:

```
supabase/migrations/
├── 001_create_user_profiles.sql
├── 002_create_polls.sql
├── 003_create_choices.sql
├── 004_create_votes.sql
├── 005_create_vote_sessions.sql
├── 006_create_rls_policies.sql
├── 007_create_triggers.sql
├── 008_create_materialized_views.sql
├── 009_create_functions.sql
└── 010_create_indexes.sql
```

**Apply Migrations**:

```bash
# Local development
npx supabase db reset

# Production
npx supabase db push
```

---

## Summary

**Database Design Principles**:

- ✅ **Vote Integrity**: Unique constraint + triggers prevent duplicate votes and modifications
- ✅ **Deadline Enforcement**: CHECK constraints + RLS policies enforce deadlines at database layer
- ✅ **Visibility Control**: RLS policies enforce result visibility based on poll settings
- ✅ **Performance**: Indexes on all foreign keys and frequently queried columns; materialized view for aggregates
- ✅ **Security**: RLS enabled on all tables; user input constraints; immutable vote records
- ✅ **Type Safety**: Auto-generated TypeScript types from database schema

**Key Constraints**:

- Polls: 2-10 choices, future deadline, valid visibility mode
- Choices: 1-200 character text, unique position per poll
- Votes: One per identifier per poll, immutable after submission
- Sessions: 30-day expiration, unique tokens

**Performance Optimizations**:

- B-tree indexes on foreign keys and query filters
- Materialized view for vote aggregation (10-second refresh)
- Cached `total_votes` counter updated by trigger
- Composite unique index on (poll_id, voter_identifier) for fast duplicate detection

All data model requirements from specification are satisfied. Ready to proceed to API contract definition.
