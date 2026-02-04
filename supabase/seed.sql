-- T027: Seed data script with 3 sample polls for testing
-- Purpose: Provide sample data for development and testing
-- Usage: Run after migrations with npx supabase db seed

-- Create test user (if not exists from signup)
INSERT INTO users (id, email, full_name, created_at)
VALUES 
  ('test-user-001', 'test@example.com', 'Test User', NOW())
ON CONFLICT (id) DO NOTHING;

-- Sample Poll 1: Active poll with live results
INSERT INTO polls (
  id,
  creator_id,
  question,
  deadline,
  visibility_mode,
  status,
  created_at
) VALUES (
  'poll-sample-001',
  'test-user-001',
  'What is your favorite programming language?',
  NOW() + INTERVAL '7 days',
  'live',
  'active',
  NOW()
) ON CONFLICT (id) DO NOTHING;

-- Choices for Poll 1
INSERT INTO poll_choices (id, poll_id, choice_text, display_order) VALUES
  ('choice-001-1', 'poll-sample-001', 'TypeScript', 1),
  ('choice-001-2', 'poll-sample-001', 'Python', 2),
  ('choice-001-3', 'poll-sample-001', 'Rust', 3),
  ('choice-001-4', 'poll-sample-001', 'Go', 4)
ON CONFLICT (id) DO NOTHING;

-- Sample votes for Poll 1
INSERT INTO votes (id, poll_id, choice_id, fingerprint_hash, voted_at) VALUES
  ('vote-001-1', 'poll-sample-001', 'choice-001-1', 'hash-001', NOW() - INTERVAL '1 hour'),
  ('vote-001-2', 'poll-sample-001', 'choice-001-1', 'hash-002', NOW() - INTERVAL '50 minutes'),
  ('vote-001-3', 'poll-sample-001', 'choice-001-2', 'hash-003', NOW() - INTERVAL '40 minutes'),
  ('vote-001-4', 'poll-sample-001', 'choice-001-3', 'hash-004', NOW() - INTERVAL '30 minutes'),
  ('vote-001-5', 'poll-sample-001', 'choice-001-1', 'hash-005', NOW() - INTERVAL '20 minutes'),
  ('vote-001-6', 'poll-sample-001', 'choice-001-2', 'hash-006', NOW() - INTERVAL '10 minutes'),
  ('vote-001-7', 'poll-sample-001', 'choice-001-4', 'hash-007', NOW() - INTERVAL '5 minutes')
ON CONFLICT (id) DO NOTHING;

-- Sample Poll 2: Active poll with hidden results
INSERT INTO polls (
  id,
  creator_id,
  question,
  deadline,
  visibility_mode,
  status,
  created_at
) VALUES (
  'poll-sample-002',
  'test-user-001',
  'Which frontend framework do you prefer?',
  NOW() + INTERVAL '3 days',
  'hidden',
  'active',
  NOW() - INTERVAL '2 hours'
) ON CONFLICT (id) DO NOTHING;

-- Choices for Poll 2
INSERT INTO poll_choices (id, poll_id, choice_text, display_order) VALUES
  ('choice-002-1', 'poll-sample-002', 'React', 1),
  ('choice-002-2', 'poll-sample-002', 'Vue', 2),
  ('choice-002-3', 'poll-sample-002', 'Svelte', 3),
  ('choice-002-4', 'poll-sample-002', 'Angular', 4),
  ('choice-002-5', 'poll-sample-002', 'Next.js', 5)
ON CONFLICT (id) DO NOTHING;

-- Sample votes for Poll 2
INSERT INTO votes (id, poll_id, choice_id, fingerprint_hash, voted_at) VALUES
  ('vote-002-1', 'poll-sample-002', 'choice-002-1', 'hash-011', NOW() - INTERVAL '90 minutes'),
  ('vote-002-2', 'poll-sample-002', 'choice-002-5', 'hash-012', NOW() - INTERVAL '80 minutes'),
  ('vote-002-3', 'poll-sample-002', 'choice-002-1', 'hash-013', NOW() - INTERVAL '70 minutes'),
  ('vote-002-4', 'poll-sample-002', 'choice-002-3', 'hash-014', NOW() - INTERVAL '60 minutes'),
  ('vote-002-5', 'poll-sample-002', 'choice-002-5', 'hash-015', NOW() - INTERVAL '50 minutes')
ON CONFLICT (id) DO NOTHING;

-- Sample Poll 3: Expired poll with results
INSERT INTO polls (
  id,
  creator_id,
  question,
  deadline,
  visibility_mode,
  status,
  created_at
) VALUES (
  'poll-sample-003',
  'test-user-001',
  'Best database for web applications?',
  NOW() - INTERVAL '1 day',
  'live',
  'expired',
  NOW() - INTERVAL '8 days'
) ON CONFLICT (id) DO NOTHING;

-- Choices for Poll 3
INSERT INTO poll_choices (id, poll_id, choice_text, display_order) VALUES
  ('choice-003-1', 'poll-sample-003', 'PostgreSQL', 1),
  ('choice-003-2', 'poll-sample-003', 'MySQL', 2),
  ('choice-003-3', 'poll-sample-003', 'MongoDB', 3),
  ('choice-003-4', 'poll-sample-003', 'Redis', 4)
ON CONFLICT (id) DO NOTHING;

-- Sample votes for Poll 3
INSERT INTO votes (id, poll_id, choice_id, fingerprint_hash, voted_at) VALUES
  ('vote-003-1', 'poll-sample-003', 'choice-003-1', 'hash-021', NOW() - INTERVAL '7 days'),
  ('vote-003-2', 'poll-sample-003', 'choice-003-1', 'hash-022', NOW() - INTERVAL '6 days'),
  ('vote-003-3', 'poll-sample-003', 'choice-003-1', 'hash-023', NOW() - INTERVAL '5 days'),
  ('vote-003-4', 'poll-sample-003', 'choice-003-2', 'hash-024', NOW() - INTERVAL '4 days'),
  ('vote-003-5', 'poll-sample-003', 'choice-003-3', 'hash-025', NOW() - INTERVAL '3 days'),
  ('vote-003-6', 'poll-sample-003', 'choice-003-1', 'hash-026', NOW() - INTERVAL '2 days'),
  ('vote-003-7', 'poll-sample-003', 'choice-003-4', 'hash-027', NOW() - INTERVAL '1 day 12 hours'),
  ('vote-003-8', 'poll-sample-003', 'choice-003-1', 'hash-028', NOW() - INTERVAL '1 day 6 hours'),
  ('vote-003-9', 'poll-sample-003', 'choice-003-2', 'hash-029', NOW() - INTERVAL '1 day 3 hours'),
  ('vote-003-10', 'poll-sample-003', 'choice-003-1', 'hash-030', NOW() - INTERVAL '1 day 1 hour')
ON CONFLICT (id) DO NOTHING;

-- Refresh materialized view to include sample data
REFRESH MATERIALIZED VIEW CONCURRENTLY poll_results_aggregated;

-- Verify seed data
SELECT 
  p.question,
  p.status,
  p.visibility_mode,
  COUNT(v.id) as vote_count
FROM polls p
LEFT JOIN votes v ON p.id = v.poll_id
WHERE p.creator_id = 'test-user-001'
GROUP BY p.id, p.question, p.status, p.visibility_mode
ORDER BY p.created_at DESC;
