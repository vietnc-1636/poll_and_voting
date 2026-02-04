-- T188: Security audit script for RLS policies
-- Purpose: Verify all tables have Row Level Security enabled and proper policies
-- Run this manually in Supabase SQL Editor to audit security

-- ========================================
-- CHECK RLS STATUS ON ALL TABLES
-- ========================================

SELECT 
  schemaname,
  tablename,
  rowsecurity AS rls_enabled,
  CASE 
    WHEN rowsecurity THEN '✓ ENABLED'
    ELSE '✗ DISABLED (SECURITY RISK!)'
  END AS status
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- ========================================
-- LIST ALL RLS POLICIES
-- ========================================

SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd AS operation,
  qual AS using_expression,
  with_check AS with_check_expression
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- ========================================
-- VERIFY CRITICAL TABLES HAVE RLS
-- ========================================

-- Expected tables with RLS
DO $$
DECLARE
  critical_tables text[] := ARRAY[
    'users',
    'polls', 
    'poll_choices',
    'votes',
    'poll_visibility_audit'
  ];
  tbl text;
  has_rls boolean;
BEGIN
  RAISE NOTICE '=== RLS STATUS FOR CRITICAL TABLES ===';
  
  FOREACH tbl IN ARRAY critical_tables LOOP
    SELECT rowsecurity INTO has_rls
    FROM pg_tables
    WHERE schemaname = 'public' AND tablename = tbl;
    
    IF has_rls THEN
      RAISE NOTICE '✓ % - RLS ENABLED', tbl;
    ELSE
      RAISE WARNING '✗ % - RLS DISABLED! SECURITY RISK!', tbl;
    END IF;
  END LOOP;
END $$;

-- ========================================
-- CHECK FOR TABLES WITHOUT RLS POLICIES
-- ========================================

-- Find tables with RLS enabled but no policies (will block all access)
SELECT 
  t.tablename,
  COUNT(p.policyname) AS policy_count,
  CASE 
    WHEN COUNT(p.policyname) = 0 THEN '⚠️ NO POLICIES (access blocked)'
    ELSE '✓ Has policies'
  END AS status
FROM pg_tables t
LEFT JOIN pg_policies p ON t.tablename = p.tablename
WHERE t.schemaname = 'public' 
  AND t.rowsecurity = true
GROUP BY t.tablename
ORDER BY policy_count ASC, t.tablename;

-- ========================================
-- VERIFY POLICY COMPLETENESS
-- ========================================

-- Check each table has policies for all operations (SELECT, INSERT, UPDATE, DELETE)
SELECT 
  tablename,
  STRING_AGG(DISTINCT cmd::text, ', ' ORDER BY cmd::text) AS operations_covered,
  CASE 
    WHEN COUNT(DISTINCT cmd) >= 4 THEN '✓ All operations covered'
    ELSE '⚠️ Missing operations: ' || 
         (SELECT STRING_AGG(op, ', ')
          FROM (SELECT unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE']) AS op) ops
          WHERE op NOT IN (SELECT DISTINCT cmd::text FROM pg_policies p2 WHERE p2.tablename = p.tablename))
  END AS completeness
FROM pg_policies p
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY tablename;

-- ========================================
-- CHECK FOR OVERLY PERMISSIVE POLICIES
-- ========================================

-- Find policies that allow access to all users (potential security risk)
SELECT 
  tablename,
  policyname,
  cmd AS operation,
  qual AS using_clause,
  CASE 
    WHEN qual IS NULL OR qual = 'true' THEN '⚠️ ALLOWS ALL (may be intentional for public data)'
    ELSE '✓ Restricted'
  END AS risk_level
FROM pg_policies
WHERE schemaname = 'public'
  AND (qual IS NULL OR qual = 'true')
ORDER BY tablename, policyname;

-- ========================================
-- VERIFY USER-SPECIFIC POLICIES
-- ========================================

-- Check that user-owned tables have creator_id restrictions
DO $$
DECLARE
  table_checks text[][] := ARRAY[
    ARRAY['polls', 'creator_id'],
    ARRAY['poll_visibility_audit', 'changed_by']
  ];
  tbl text;
  col text;
  has_policy boolean;
BEGIN
  RAISE NOTICE '=== USER-SPECIFIC POLICY CHECKS ===';
  
  FOR i IN 1..array_length(table_checks, 1) LOOP
    tbl := table_checks[i][1];
    col := table_checks[i][2];
    
    SELECT EXISTS(
      SELECT 1 FROM pg_policies
      WHERE tablename = tbl
        AND schemaname = 'public'
        AND (qual LIKE '%' || col || '%' OR with_check LIKE '%' || col || '%')
    ) INTO has_policy;
    
    IF has_policy THEN
      RAISE NOTICE '✓ % has %=auth.uid() policy', tbl, col;
    ELSE
      RAISE WARNING '✗ % missing %=auth.uid() policy!', tbl, col;
    END IF;
  END LOOP;
END $$;

-- ========================================
-- CHECK FOR PUBLIC ACCESS POLICIES
-- ========================================

-- Verify polls can be read by public for voting
DO $$
BEGIN
  IF EXISTS(
    SELECT 1 FROM pg_policies
    WHERE tablename = 'polls'
      AND cmd = 'SELECT'
      AND schemaname = 'public'
  ) THEN
    RAISE NOTICE '✓ polls table has public SELECT policy for voting';
  ELSE
    RAISE WARNING '✗ polls table missing public SELECT policy - voting may not work!';
  END IF;
  
  IF EXISTS(
    SELECT 1 FROM pg_policies
    WHERE tablename = 'votes'
      AND cmd = 'INSERT'
      AND schemaname = 'public'
  ) THEN
    RAISE NOTICE '✓ votes table has INSERT policy for voting';
  ELSE
    RAISE WARNING '✗ votes table missing INSERT policy - voting will not work!';
  END IF;
END $$;

-- ========================================
-- SUMMARY REPORT
-- ========================================

-- Generate summary of RLS security status
DO $$
DECLARE
  total_tables int;
  tables_with_rls int;
  tables_without_rls int;
  total_policies int;
BEGIN
  SELECT COUNT(*) INTO total_tables FROM pg_tables WHERE schemaname = 'public';
  SELECT COUNT(*) INTO tables_with_rls FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = true;
  SELECT COUNT(*) INTO total_policies FROM pg_policies WHERE schemaname = 'public';
  tables_without_rls := total_tables - tables_with_rls;
  
  RAISE NOTICE '=== RLS SECURITY AUDIT SUMMARY ===';
  RAISE NOTICE 'Total tables: %', total_tables;
  RAISE NOTICE 'Tables with RLS: %', tables_with_rls;
  RAISE NOTICE 'Tables without RLS: %', tables_without_rls;
  RAISE NOTICE 'Total policies: %', total_policies;
  
  IF tables_without_rls > 0 THEN
    RAISE WARNING 'SECURITY RISK: % tables without RLS!', tables_without_rls;
  ELSE
    RAISE NOTICE '✓ ALL TABLES HAVE RLS ENABLED';
  END IF;
  
  IF total_policies < tables_with_rls THEN
    RAISE WARNING 'Some tables may have insufficient policies';
  END IF;
END $$;

-- ========================================
-- RECOMMENDATIONS
-- ========================================

-- Generate recommendations for security improvements
COMMENT ON SCHEMA public IS 'T188: Run this audit script regularly to verify RLS security. 
All user-facing tables must have RLS enabled with appropriate policies.
Public tables (polls, poll_choices) should allow SELECT but restrict INSERT/UPDATE/DELETE.
User-owned tables (polls, votes) must enforce creator_id or user authentication checks.';
