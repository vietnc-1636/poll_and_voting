-- T177: Database indexes verification and query performance testing
-- Purpose: Ensure all critical queries have optimal indexes
-- Performance target: <100ms per SC-002

-- ========================================
-- VERIFY EXISTING INDEXES
-- ========================================

-- Check all existing indexes
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- ========================================
-- ADD MISSING INDEXES
-- ========================================

-- Users table: Email lookup (for login)
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Polls table: Creator lookup (for dashboard)
CREATE INDEX IF NOT EXISTS idx_polls_creator_id ON polls(creator_id);

-- Polls table: Status filter (for active/closed polls)
CREATE INDEX IF NOT EXISTS idx_polls_status ON polls(status);

-- Polls table: Composite index for creator + status (most common dashboard query)
CREATE INDEX IF NOT EXISTS idx_polls_creator_status ON polls(creator_id, status);

-- Polls table: Deadline range queries (for expiration checks)
CREATE INDEX IF NOT EXISTS idx_polls_deadline ON polls(deadline);

-- Polls table: Created at (for sorting newest first)
CREATE INDEX IF NOT EXISTS idx_polls_created_at ON polls(created_at DESC);

-- Votes table: Poll lookup (for results aggregation)
CREATE INDEX IF NOT EXISTS idx_votes_poll_id ON votes(poll_id);

-- Votes table: Fingerprint lookup (for duplicate vote detection)
CREATE INDEX IF NOT EXISTS idx_votes_fingerprint_hash ON votes(fingerprint_hash);

-- Votes table: Composite index for poll + fingerprint (most common voting query)
CREATE INDEX IF NOT EXISTS idx_votes_poll_fingerprint ON votes(poll_id, fingerprint_hash);

-- Votes table: Choice lookup (for vote distribution)
CREATE INDEX IF NOT EXISTS idx_votes_choice_id ON votes(choice_id);

-- Votes table: Voted at (for recent votes display)
CREATE INDEX IF NOT EXISTS idx_votes_voted_at ON votes(voted_at DESC);

-- Poll choices table: Poll lookup (for choice fetching)
CREATE INDEX IF NOT EXISTS idx_poll_choices_poll_id ON poll_choices(poll_id);

-- Poll choices table: Display order (for ordered display)
CREATE INDEX IF NOT EXISTS idx_poll_choices_poll_display ON poll_choices(poll_id, display_order);

-- Poll visibility audit: Poll lookup (for audit trail)
CREATE INDEX IF NOT EXISTS idx_visibility_audit_poll_id ON poll_visibility_audit(poll_id);

-- Poll visibility audit: Changed at (for recent changes)
CREATE INDEX IF NOT EXISTS idx_visibility_audit_changed_at ON poll_visibility_audit(changed_at DESC);

-- ========================================
-- QUERY PERFORMANCE TESTS
-- ========================================

-- Test 1: Dashboard query (creator's polls with status filter)
EXPLAIN ANALYZE
SELECT * FROM polls
WHERE creator_id = 'test-user-id'
  AND status = 'active'
ORDER BY created_at DESC
LIMIT 20;
-- Expected: Index Scan using idx_polls_creator_status
-- Target: <50ms

-- Test 2: Voting query (check existing vote)
EXPLAIN ANALYZE
SELECT * FROM votes
WHERE poll_id = 'test-poll-id'
  AND fingerprint_hash = 'test-hash';
-- Expected: Index Scan using idx_votes_poll_fingerprint
-- Target: <10ms

-- Test 3: Results aggregation (using materialized view)
EXPLAIN ANALYZE
SELECT * FROM poll_results_aggregated
WHERE poll_id = 'test-poll-id';
-- Expected: Index Scan using poll_results_aggregated_poll_id_idx
-- Target: <10ms

-- Test 4: Recent votes query
EXPLAIN ANALYZE
SELECT v.*, pc.choice_text
FROM votes v
JOIN poll_choices pc ON v.choice_id = pc.id
WHERE v.poll_id = 'test-poll-id'
ORDER BY v.voted_at DESC
LIMIT 10;
-- Expected: Index Scan using idx_votes_poll_id
-- Target: <20ms

-- Test 5: Poll expiration check (Edge Function)
EXPLAIN ANALYZE
SELECT id, question, deadline
FROM polls
WHERE status = 'active'
  AND deadline < NOW()
LIMIT 100;
-- Expected: Index Scan using idx_polls_status
-- Target: <50ms

-- ========================================
-- INDEX USAGE STATISTICS
-- ========================================

-- Monitor index usage over time
SELECT
  schemaname,
  tablename,
  indexname,
  idx_scan as index_scans,
  idx_tup_read as tuples_read,
  idx_tup_fetch as tuples_fetched
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY idx_scan DESC;

-- Find unused indexes (candidates for removal)
SELECT
  schemaname,
  tablename,
  indexname,
  idx_scan
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
  AND idx_scan = 0
  AND indexname NOT LIKE '%_pkey';  -- Exclude primary keys

-- ========================================
-- TABLE STATISTICS
-- ========================================

-- Check table sizes and row counts
SELECT
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size,
  n_live_tup AS row_count,
  n_dead_tup AS dead_rows
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- ========================================
-- VACUUM AND ANALYZE
-- ========================================

-- Keep statistics up-to-date for query planner
ANALYZE users;
ANALYZE polls;
ANALYZE poll_choices;
ANALYZE votes;
ANALYZE poll_results_aggregated;
ANALYZE poll_visibility_audit;

-- ========================================
-- PERFORMANCE MONITORING QUERIES
-- ========================================

-- Find slow queries (requires pg_stat_statements extension)
-- Enable in Supabase: CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

/*
SELECT
  query,
  calls,
  total_exec_time,
  mean_exec_time,
  max_exec_time
FROM pg_stat_statements
WHERE query LIKE '%polls%' OR query LIKE '%votes%'
ORDER BY mean_exec_time DESC
LIMIT 10;
*/

COMMENT ON INDEX idx_polls_creator_status IS 'T177: Composite index for dashboard queries (creator + status filter)';
COMMENT ON INDEX idx_votes_poll_fingerprint IS 'T177: Composite index for duplicate vote detection';
COMMENT ON INDEX idx_poll_choices_poll_display IS 'T177: Composite index for ordered choice fetching';
