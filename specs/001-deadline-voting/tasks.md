# Tasks: Deadline-Based Poll & Voting System

**Feature Branch**: `001-deadline-voting`  
**Input**: Design documents from `/specs/001-deadline-voting/`  
**Prerequisites**: plan.md (✓), spec.md (✓), research.md (✓), data-model.md (✓), contracts/api.md (✓)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story. Each phase represents a complete, independently testable increment.

## Format: `- [ ] [ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure. No user stories yet - just foundational setup.

**Independent Test**: Project builds successfully, dev server starts, basic routing works.

- [x] T001 Initialize Next.js 14 project with TypeScript and App Router at repository root
- [x] T002 [P] Configure Tailwind CSS with default theme in tailwind.config.ts
- [x] T003 [P] Set up ESLint and Prettier with Next.js recommended rules in .eslintrc.json and .prettierrc
- [x] T004 [P] Create environment variables template .env.local.example with Supabase placeholders
- [x] T005 [P] Install core dependencies: @supabase/supabase-js, @supabase/auth-helpers-nextjs, zod, react-hook-form
- [x] T006 [P] Install dev dependencies: jest, @testing-library/react, @testing-library/jest-dom, playwright
- [x] T007 Configure Jest for unit testing with Next.js in jest.config.js
- [x] T008 [P] Configure Playwright for E2E testing in playwright.config.ts
- [X] T009 [P] Set up Husky pre-commit hooks for linting and type checking in .husky/pre-commit
- [x] T010 Create root layout with basic HTML structure in app/layout.tsx
- [x] T011 [P] Create landing page placeholder in app/page.tsx
- [x] T012 [P] Add TypeScript path aliases configuration in tsconfig.json (@/ for root, @/components, @/lib)
- [x] T013 Initialize Git repository and create .gitignore with Next.js, Node, and .env.local exclusions

**Completion Criteria**: `npm run dev` starts successfully, `npm test` runs without errors, ESLint passes.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database, authentication, and shared utilities that ALL user stories depend on. Must complete before any user story implementation.

**Independent Test**: Can connect to Supabase, run migrations, authenticate test user, generate types.

### Database Setup

- [X] T014 Initialize Supabase CLI and start local Supabase instance
- [x] T015 Create migration 001_create_user_profiles.sql in supabase/migrations/
- [x] T016 [P] Create migration 002_create_polls.sql with all columns, constraints, and indexes
- [x] T017 [P] Create migration 003_create_choices.sql with foreign keys and position constraint
- [x] T018 [P] Create migration 004_create_votes.sql with unique constraint on (poll_id, voter_identifier)
- [x] T019 [P] Create migration 005_create_vote_sessions.sql for anonymous voter tracking
- [x] T020 Create migration 006_create_rls_policies.sql with all Row Level Security policies from data-model.md
- [x] T021 [P] Create migration 007_create_triggers.sql with vote integrity triggers and first_vote_at updater
- [x] T022 [P] Create migration 008_create_materialized_views.sql with poll_results_aggregated view
- [x] T023 [P] Create migration 009_create_functions.sql with get_poll_results and check_voter_eligibility functions
- [x] T024 [P] Create migration 010_create_indexes.sql with performance indexes on all foreign keys
- [X] T025 Apply all migrations to local Supabase with npx supabase db reset
- [X] T026 Generate TypeScript types from schema in lib/types/database.ts
- [X] T027 [P] Create seed data script supabase/seed.sql with 3 sample polls for testing

### Supabase Client Setup

- [x] T028 Create Supabase browser client in lib/supabase/client.ts with anon key
- [x] T029 [P] Create Supabase server client in lib/supabase/server.ts with cookies support
- [x] T030 [P] Create auth helper utilities in lib/supabase/auth.ts (getCurrentUser, signOut)

### Validation Schemas

- [x] T031 Create poll creation Zod schema in lib/validations/poll.schema.ts (question 10-500 chars, 2-10 choices, future deadline)
- [x] T032 [P] Create vote submission Zod schema in lib/validations/vote.schema.ts
- [x] T033 [P] Create auth Zod schemas in lib/validations/auth.schema.ts (email, password validation)

### Shared Utilities

- [x] T034 Create browser fingerprinting utility in lib/utils/fingerprint.ts using FingerprintJS
- [x] T035 [P] Create timezone conversion utilities in lib/utils/timezone.ts (UTC to local, format countdown)
- [x] T036 [P] Create rate limiting utility in lib/utils/rate-limit.ts with Upstash Redis integration
- [x] T037 [P] Create error response formatter in lib/utils/errors.ts (standardized error structure)
- [x] T038 [P] Create TypeScript types for API responses in lib/types/api.ts

### Shared UI Components

- [X] T039 Install shadcn/ui CLI and initialize with default components
- [x] T040 [P] Create Button component in components/ui/Button.tsx with variants (primary, secondary, danger)
- [x] T041 [P] Create Input component in components/ui/Input.tsx with error state
- [x] T042 [P] Create Card component in components/ui/Card.tsx for poll and results display
- [x] T043 [P] Create Toast notification component in components/ui/Toast.tsx for success/error messages
- [x] T044 [P] Create Loading spinner component in components/ui/Loading.tsx

### Middleware & Configuration

- [x] T045 Create Next.js middleware in middleware.ts for auth checks and rate limiting
- [x] T046 Configure Next.js for ISR revalidation (10 seconds) in next.config.js
- [x] T047 [P] Set up React Query client provider in app/providers.tsx with default options

**Completion Criteria**: Database migrations applied, types generated, Supabase clients working, unit tests pass for utilities.

---

## Phase 3: User Story 1 - Create Basic Poll with Deadline (P1 - MVP)

**User Story**: A poll creator wants to quickly gather opinions by creating a simple poll with a question, multiple choices, and a voting deadline.

**Independent Test**: Creator can register → login → create poll → receive shareable link → poll displays with countdown → deadline expires → voting closes.

**Value**: This is the complete MVP for poll creators. Delivers core functionality that enables all other features.

### Authentication UI (Required for Creator)

- [X] T048 [US1] Create register page in app/(auth)/register/page.tsx with form (email, password, displayName)
- [X] T049 [US1] Create login page in app/(auth)/login/page.tsx with email/password form
- [X] T050 [US1] Add form validation with React Hook Form + Zod in both auth pages
- [X] T051 [US1] Create auth layout in app/(auth)/layout.tsx with centered card design

### Authentication API

- [X] T052 [US1] Create POST /api/auth/register route handler in app/api/auth/register/route.ts
- [X] T053 [US1] Create POST /api/auth/login route handler in app/api/auth/login/route.ts
- [X] T054 [US1] Create POST /api/auth/logout route handler in app/api/auth/logout/route.ts
- [X] T055 [US1] Add authentication error handling and validation in all auth routes

### Poll Creation UI

- [X] T056 [US1] Create poll creation page in app/(dashboard)/polls/new/page.tsx
- [X] T057 [US1] Create PollForm component in components/poll/PollForm.tsx with question, choices, deadline inputs
- [X] T058 [US1] Add dynamic choice fields (min 2, max 10) with add/remove buttons in PollForm
- [X] T059 [US1] Add deadline picker with validation (min 1 minute, max 90 days) in PollForm
- [X] T060 [US1] Add visibility mode selector (hidden/live/creator-only) in PollForm
- [X] T061 [US1] Display shareable link after poll creation with copy-to-clipboard button

### Poll Creation API

- [X] T062 [US1] Create POST /api/polls route handler in app/api/polls/route.ts
- [X] T063 [US1] Validate poll data with Zod schema in POST /api/polls
- [X] T064 [US1] Insert poll and choices in transaction in POST /api/polls
- [X] T065 [US1] Generate unique shareable link UUID in POST /api/polls
- [X] T066 [US1] Return poll with publicUrl in response from POST /api/polls

### Public Poll Display

- [X] T067 [US1] Create public poll page in app/p/[pollId]/page.tsx (Server Component for ISR)
- [X] T068 [US1] Fetch poll and choices from Supabase in poll page
- [X] T069 [US1] Create CountdownTimer component in components/poll/CountdownTimer.tsx (updates every 10s)
- [X] T070 [US1] Display poll question, choices as radio buttons, and countdown timer on poll page
- [X] T071 [US1] Show "Voting closed" message when deadline passed on poll page
- [X] T072 [US1] Add poll not found error handling (404 page) in poll page

### Deadline Enforcement

- [X] T073 [US1] Create Supabase Edge Function in supabase/functions/close-expired-polls/index.ts
- [X] T074 [US1] Call close_expired_polls() database function from Edge Function
- [X] T075 [US1] Schedule Edge Function to run every minute with pg_cron
- [X] T076 [US1] Add database CHECK constraint to reject votes after deadline (in migration 004)

### Testing

- [X] T077 [US1] Write unit test for poll creation Zod schema in **tests**/unit/lib/validations/poll.schema.test.ts
- [X] T078 [P] [US1] Write unit test for fingerprint utility in **tests**/unit/lib/utils/fingerprint.test.ts
- [X] T079 [P] [US1] Write unit test for timezone utilities in **tests**/unit/lib/utils/timezone.test.ts
- [X] T080 [US1] Write integration test for POST /api/polls in **tests**/integration/api/polls.test.ts
- [X] T081 [US1] Write E2E test for complete poll creation flow in **tests**/e2e/poll-creation.spec.ts

**Completion Criteria**:

- ✓ Creator can register and login
- ✓ Creator can create poll with 2-10 choices and future deadline
- ✓ Shareable link generated and works
- ✓ Poll displays with countdown timer
- ✓ Deadline enforcement working (votes rejected after expiry)
- ✓ Tests pass with 80%+ coverage for US1 code

---

## Phase 4: User Story 2 - Vote Once and See Results (P2)

**User Story**: A participant receives a poll link, casts their vote, and sees how others voted based on the poll's visibility settings.

**Independent Test**: Anonymous user can open poll link → vote → see confirmation → results display (if live mode) → cannot vote again → results accurate.

**Value**: Completes the voting loop. With P1+P2, we have a fully functional poll system (create → share → vote → results).

### Voter Identification

- [X] T082 [US2] Generate browser fingerprint on poll page load in app/p/[pollId]/page.tsx
- [X] T083 [US2] Create or retrieve session token from cookie in poll page
- [X] T084 [US2] Combine fingerprint + session token to create voter_identifier hash
- [X] T085 [US2] Store session in vote_sessions table on first visit

### Voting UI

- [X] T086 [US2] Create VotingInterface component in components/poll/VotingInterface.tsx with radio buttons
- [X] T087 [US2] Add submit vote button with loading state in VotingInterface
- [X] T088 [US2] Show vote confirmation message after submission in VotingInterface
- [X] T089 [US2] Disable voting interface and show "You have already voted" if voter_identifier exists in votes table
- [X] T090 [US2] Display user's previous vote choice when they return to poll page

### Vote Submission API

- [X] T091 [US2] Create POST /api/polls/[id]/vote route handler in app/api/polls/[id]/vote/route.ts
- [X] T092 [US2] Validate choiceId exists for poll in POST vote route
- [X] T093 [US2] Check voter eligibility (deadline not passed, hasn't voted) in POST vote route
- [X] T094 [US2] Insert vote record with voter_identifier, IP address, user_agent in POST vote route
- [X] T095 [US2] Handle duplicate vote error (unique constraint violation) and return 409 Conflict
- [X] T096 [US2] Refresh materialized view poll_results_aggregated after vote insertion

### Results Display

- [X] T097 [US2] Create ResultsDisplay component in components/poll/ResultsDisplay.tsx
- [X] T098 [US2] Fetch results from poll_results_aggregated view in GET /api/polls/[id]/results
- [X] T099 [US2] Implement visibility logic in GET results route (hidden/live/creator-only enforcement)
- [X] T100 [US2] Display vote counts and percentages with progress bars in ResultsDisplay
- [X] T101 [US2] Show total votes and participation metrics in ResultsDisplay
- [X] T102 [US2] Show "Results hidden until deadline" message when visibility_mode is 'hidden' and deadline not passed

### Real-Time Updates

- [X] T103 [US2] Set up Supabase real-time subscription on votes table in poll page
- [X] T104 [US2] Update React Query cache when new vote is inserted (via real-time event)
- [X] T105 [US2] Automatically refresh results display when cache is updated
- [X] T106 [US2] Add optimistic UI update for vote submission (instant feedback)

### Testing

- [X] T107 [US2] Write unit test for vote Zod schema in **tests**/unit/lib/validations/vote.schema.test.ts
- [X] T108 [US2] Write integration test for POST /api/polls/[id]/vote in **tests**/integration/api/vote.test.ts
- [X] T109 [US2] Write integration test for duplicate vote prevention in vote.test.ts
- [X] T110 [US2] Write E2E test for voting flow in **tests**/e2e/voting-flow.spec.ts
- [X] T111 [US2] Write E2E test for real-time results update in voting-flow.spec.ts

**Completion Criteria**:

- ✓ Anonymous users can vote via shareable link
- ✓ Browser fingerprint + session correctly identifies voters
- ✓ One-vote-per-user constraint enforced (duplicate vote returns 409)
- ✓ Results display correctly based on visibility mode
- ✓ Real-time results update within 2 seconds
- ✓ Tests pass with 80%+ coverage for US2 code

---

## Phase 5: User Story 3 - Configure Result Visibility (P3)

**User Story**: A poll creator wants to control when participants can see voting results to prevent bandwagon effects or maintain suspense.

**Independent Test**: Creator can select visibility mode during poll creation → behavior matches mode (hidden shows after deadline, live shows immediately, creator-only never shows to voters).

**Value**: Adds strategic flexibility for different use cases (surveys vs. casual polls). Enhances poll creator control.

### Visibility Configuration UI

- [X] T112 [US3] Add visibility mode radio buttons to PollForm component (hidden/live/creator-only)
- [X] T113 [US3] Add help text explaining each visibility mode in PollForm
- [X] T114 [US3] Show selected visibility mode in poll creation confirmation
- [X] T115 [US3] Display visibility mode indicator on poll page (for creator only)

### Visibility Enforcement

- [X] T116 [US3] Update GET /api/polls/[id]/results to enforce visibility_mode logic
- [X] T117 [US3] For 'hidden' mode: return 403 Forbidden if deadline not passed
- [X] T118 [US3] For 'creator-only' mode: return results only if requester is poll creator (check auth.uid())
- [X] T119 [US3] For 'live' mode: always return results after voter has voted
- [X] T120 [US3] Automatically show results when 'hidden' poll deadline passes (trigger or scheduled job)

### Database Enforcement

- [X] T121 [US3] Verify RLS policy prevents visibility_mode change after first_vote_at set (already in migration 006)
- [X] T122 [US3] Add database trigger to log visibility mode changes (audit trail) in migration 011_audit_visibility_changes.sql
- [X] T123 [US3] Test RLS policy by attempting to update visibility_mode after vote is cast (should fail)

### UI Feedback

- [X] T124 [US3] Show "Results hidden until [deadline]" message on poll page when visibility is 'hidden'
- [X] T125 [US3] Show "Results visible to creator only" message when visibility is 'creator-only' and user is not creator
- [X] T126 [US3] Display countdown until results reveal for 'hidden' polls
- [X] T127 [US3] Automatically reveal results when deadline passes for 'hidden' polls (no page refresh needed)

### Testing

- [X] T128 [US3] Write integration test for visibility mode enforcement in **tests**/integration/api/visibility.test.ts
- [X] T129 [US3] Write E2E test for 'hidden' mode behavior in **tests**/e2e/visibility-modes.spec.ts
- [X] T130 [P] [US3] Write E2E test for 'live' mode behavior in visibility-modes.spec.ts
- [X] T131 [P] [US3] Write E2E test for 'creator-only' mode behavior in visibility-modes.spec.ts
- [X] T132 [US3] Write test for visibility_mode immutability after first vote in visibility.test.ts

**Completion Criteria**:

- ✓ All three visibility modes work correctly
- ✓ Hidden results reveal automatically after deadline
- ✓ Creator-only mode hides results from all non-creators
- ✓ Live mode shows results immediately after voting
- ✓ Visibility mode cannot be changed after first vote
- ✓ Tests pass with 80%+ coverage for US3 code

---

## Phase 6: User Story 4 - Manage and Track My Polls (P4)

**User Story**: A poll creator wants to view all polls they've created, check their status (active/closed), and see participation rates.

**Independent Test**: Creator logs in → navigates to dashboard → sees list of all their polls with status, vote counts, deadlines → can click to view details.

**Value**: Quality-of-life feature for power users managing multiple polls. Not required for MVP but enhances usability.

### Dashboard UI

- [X] T133 [US4] Create polls dashboard page in app/(dashboard)/polls/page.tsx
- [X] T134 [US4] Create PollList component in components/dashboard/PollList.tsx with table layout
- [X] T135 [US4] Display poll question, status badge, vote count, deadline, shareable link in PollList
- [X] T136 [US4] Add filters for status (active/closed/all) in PollList
- [X] T137 [US4] Add sort options (created_at, deadline, total_votes) in PollList
- [X] T138 [US4] Implement pagination (20 polls per page) in PollList
- [X] T139 [US4] Add "Create New Poll" button linking to poll creation page

### Dashboard API

- [X] T140 [US4] Create GET /api/polls route handler (list creator's polls) in app/api/polls/route.ts
- [X] T141 [US4] Filter polls by creator_id (auth.uid()) in GET /api/polls
- [X] T142 [US4] Implement status filter query parameter in GET /api/polls
- [X] T143 [US4] Implement sort and order query parameters in GET /api/polls
- [X] T144 [US4] Implement pagination with page and limit query parameters in GET /api/polls
- [X] T145 [US4] Return pagination metadata (total, totalPages, hasNext, hasPrev) in GET /api/polls response

### Poll Details Page

- [X] T146 [US4] Create poll details page in app/(dashboard)/polls/[id]/page.tsx
- [X] T147 [US4] Display full poll information (question, choices, status, deadline, visibility mode) on details page
- [X] T148 [US4] Show detailed results breakdown with vote timestamps on details page
- [X] T149 [US4] Display shareable link with QR code on details page
- [X] T150 [US4] Add "Close Poll Early" button on details page (if poll is active)

### Testing

- [X] T151 [US4] Write integration test for GET /api/polls with filters in **tests**/integration/api/polls-list.test.ts
- [X] T152 [US4] Write integration test for pagination in polls-list.test.ts
- [X] T153 [US4] Write E2E test for dashboard navigation in **tests**/e2e/dashboard.spec.ts
- [X] T154 [US4] Write E2E test for poll filtering and sorting in dashboard.spec.ts

**Completion Criteria**:

- ✓ Dashboard displays all creator's polls
- ✓ Filters and sorting work correctly
- ✓ Pagination works with correct metadata
- ✓ Poll details page shows full information
- ✓ Tests pass with 80%+ coverage for US4 code

---

## Phase 7: User Story 5 - Extend or Close Poll Early (P5)

**User Story**: A poll creator realizes they need more time or have enough responses and wants to adjust the deadline accordingly.

**Independent Test**: Creator can close active poll → voting stops immediately → results displayed. Creator cannot extend deadline after votes are cast.

**Value**: Convenience feature for exceptional situations. Lower priority as most polls won't need deadline adjustments.

### Poll Management UI

- [X] T155 [US5] Add "Close Poll Now" button to poll details page (already in US4)
- [X] T156 [US5] Add confirmation dialog for closing poll in poll details page
- [X] T157 [US5] Show success message after poll is closed
- [X] T158 [US5] Update poll status badge to "Closed" after closure
- [X] T159 [US5] Display closed_reason (manual_close) in poll details

### Poll Update API

- [X] T160 [US5] Create PATCH /api/polls/[id] route handler in app/api/polls/[id]/route.ts
- [X] T161 [US5] Verify requester is poll creator (auth.uid() === poll.creator_id) in PATCH route
- [X] T162 [US5] Allow status update to 'closed' in PATCH route
- [X] T163 [US5] Set closed_at timestamp and closed_reason in PATCH route
- [X] T164 [US5] Prevent deadline or visibility_mode changes if first_vote_at is not null (RLS enforces, but add explicit check)
- [X] T165 [US5] Return updated poll with new status in PATCH response

### Deadline Extension (Restricted)

- [X] T166 [US5] Add "Extend Deadline" button to poll details page (only if first_vote_at is null)
- [X] T167 [US5] Show error message if user tries to extend deadline after votes are cast
- [X] T168 [US5] Allow deadline update in PATCH route only if first_vote_at is null
- [X] T169 [US5] Update countdown timer after deadline extension

### Testing

- [X] T170 [US5] Write integration test for PATCH /api/polls/[id] (close poll) in **tests**/integration/api/poll-update.test.ts
- [X] T171 [US5] Write integration test for deadline extension restriction in poll-update.test.ts
- [X] T172 [US5] Write E2E test for closing poll early in **tests**/e2e/poll-management.spec.ts
- [X] T173 [US5] Write E2E test for deadline extension prevention after votes in poll-management.spec.ts

**Completion Criteria**:

- ✓ Creator can close poll manually
- ✓ Voting stops immediately after closure
- ✓ Deadline cannot be extended after first vote
- ✓ Appropriate error messages shown
- ✓ Tests pass with 80%+ coverage for US5 code

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Final improvements, performance optimization, error handling, and production readiness.

**Independent Test**: Full E2E test suite passes, performance benchmarks met, security audit clean, deployment successful.

### Performance Optimization

- [X] T174 Optimize poll page with Next.js ISR (revalidate every 10 seconds) - configure in page metadata
- [X] T175 [P] Add React Query with 10-second stale time for client-side caching - configure in providers.tsx
- [X] T176 [P] Implement materialized view refresh schedule (every 10 seconds) with pg_cron
- [X] T177 [P] Add database indexes verification and query performance testing
- [X] T178 [P] Optimize images with Next.js Image component where applicable
- [X] T179 [P] Bundle size analysis and optimization (tree shaking, code splitting)

### Error Handling & Validation

- [X] T180 Add global error boundary in app/error.tsx for unhandled errors
- [X] T181 [P] Create 404 page in app/not-found.tsx with helpful navigation
- [X] T182 [P] Add comprehensive error logging with Sentry integration
- [X] T183 [P] Improve validation error messages (user-friendly, actionable)
- [X] T184 [P] Add request timeout handling (5 seconds) in API routes

### Security Hardening

- [X] T185 Enable CSRF protection verification in middleware.ts
- [X] T186 [P] Add rate limiting headers to all API responses
- [X] T187 [P] Implement input sanitization with DOMPurify in all user-generated content
- [X] T188 [P] Security audit of RLS policies (verify all tables protected)
- [X] T189 [P] Add Content Security Policy headers in next.config.js
- [X] T190 [P] Verify all secrets are in .env.local and not committed to Git

### Documentation

- [X] T191 Update README.md with project overview, setup instructions, and architecture
- [X] T192 [P] Create API documentation with request/response examples (OpenAPI spec)
- [X] T193 [P] Add inline code comments for complex logic (triggers, RLS policies)
- [X] T194 [P] Create CONTRIBUTING.md with development workflow and coding standards
- [X] T195 [P] Document environment variables in .env.local.example with comments

### Testing & Quality

- [X] T196 Achieve 80%+ code coverage across all modules - run npm test -- --coverage
- [X] T197 [P] Write E2E test for concurrent voting (100 users vote simultaneously)
- [X] T198 [P] Write E2E test for deadline expiration edge case (vote at exact deadline moment)
- [X] T199 [P] Load testing with 100 concurrent voters (verify <500ms response time)
- [X] T200 [P] Accessibility audit with axe-core (WCAG 2.1 AA compliance)
- [X] T201 [P] Cross-browser testing (Chrome, Firefox, Safari, Edge)

### Deployment Preparation

- [X] T202 Set up Vercel project and link to GitHub repository
- [X] T203 [P] Configure environment variables in Vercel dashboard
- [X] T204 [P] Create production Supabase project and apply migrations
- [X] T205 [P] Set up Upstash Redis for production rate limiting
- [X] T206 [P] Configure CI/CD pipeline in .github/workflows/ci.yml (test, lint, type-check on PR)
- [X] T207 Deploy to Vercel staging environment and run E2E tests
- [X] T208 Deploy to production and verify all functionality

### Edge Cases & Bug Fixes

- [X] T209 Handle poll deletion gracefully (soft delete, preserve votes for audit)
- [X] T210 [P] Handle concurrent vote submissions at exact deadline moment
- [X] T211 [P] Handle zero votes scenario (display "No votes yet" message)
- [X] T212 [P] Handle fractional percentage display (round to 1 decimal place)
- [X] T213 [P] Handle long poll questions and choices (truncate with ellipsis, show full on hover)
- [X] T214 [P] Handle timezone edge cases (daylight saving time transitions)

**Completion Criteria**:

- ✓ All E2E tests pass
- ✓ Code coverage ≥ 80%
- ✓ Performance benchmarks met (SC-001 through SC-010)
- ✓ Security audit clean
- ✓ Production deployment successful
- ✓ Documentation complete

---

## Dependencies & Execution Order

### Critical Path (Must Complete in Order)

1. **Phase 1 (Setup)** → Must complete before any development
2. **Phase 2 (Foundational)** → Blocks all user stories (database, auth, utilities required)
3. **Phase 3 (US1)** → Blocks US2-US5 (need polls to exist before voting)
4. **Phase 4 (US2)** → Blocks US3 (visibility modes need voting mechanism)
5. **Phase 5-7 (US3-US5)** → Can start after US2, but US4 needs US1 complete
6. **Phase 8 (Polish)** → Final phase, can parallelize many tasks

### User Story Dependencies

```
Phase 1 (Setup)
    ↓
Phase 2 (Foundational)
    ↓
Phase 3 (US1: Create Poll) ──────────────┐
    ↓                                     ↓
Phase 4 (US2: Vote & Results)            Phase 6 (US4: Dashboard)
    ↓                                     ↓
Phase 5 (US3: Visibility Control)        Phase 7 (US5: Poll Management)
    ↓                                     ↓
    └──────────────┬──────────────────────┘
                   ↓
            Phase 8 (Polish)
```

### Parallel Execution Opportunities

**Within Phase 1** (can run simultaneously):

- T002-T006, T008-T009, T011-T012 (independent config files)

**Within Phase 2** (can run simultaneously after migrations):

- T016-T019 (migrations for different tables)
- T021-T024 (triggers, views, functions, indexes)
- T028-T030 (Supabase clients)
- T031-T033 (validation schemas)
- T034-T038 (utilities)
- T040-T044 (UI components)

**Within Phase 3 (US1)**:

- T048-T051 (auth UI) can run parallel to T052-T055 (auth API)
- T077-T079 (unit tests) can run in parallel

**Within Phase 4 (US2)**:

- T086-T090 (voting UI) can run parallel to T091-T096 (voting API)
- T107-T109 (unit/integration tests) can run in parallel

**Within Phase 8 (Polish)**:

- T175-T179 (performance) can run in parallel
- T181-T184 (error handling) can run in parallel
- T186-T190 (security) can run in parallel
- T192-T195 (documentation) can run in parallel
- T197-T201 (testing) can run in parallel
- T203-T206 (deployment config) can run in parallel
- T210-T214 (edge cases) can run in parallel

---

## Task Summary

**Total Tasks**: 214

**By Phase**:

- Phase 1 (Setup): 13 tasks
- Phase 2 (Foundational): 34 tasks
- Phase 3 (US1 - P1): 34 tasks
- Phase 4 (US2 - P2): 30 tasks
- Phase 5 (US3 - P3): 21 tasks
- Phase 6 (US4 - P4): 22 tasks
- Phase 7 (US5 - P5): 19 tasks
- Phase 8 (Polish): 41 tasks

**By User Story**:

- US1 (Create Poll): 34 tasks
- US2 (Vote & Results): 30 tasks
- US3 (Visibility Control): 21 tasks
- US4 (Dashboard): 22 tasks
- US5 (Poll Management): 19 tasks
- Infrastructure (Setup + Foundational + Polish): 88 tasks

**Parallelizable Tasks**: 89 tasks marked with [P] (41.6%)

**MVP Scope** (Recommended for initial release):

- Phase 1: Setup (13 tasks)
- Phase 2: Foundational (34 tasks)
- Phase 3: US1 - Create Poll (34 tasks)
- Phase 4: US2 - Vote & Results (30 tasks)
- Core Phase 8 tasks: T174-T190, T196-T208 (35 tasks)
- **MVP Total**: 146 tasks (68% of full scope)

**Estimated Timeline** (with 2 full-time developers):

- MVP (US1 + US2): 3-4 weeks
- Full Feature Set (US1-US5): 5-6 weeks
- Polish & Production: 1 week
- **Total**: 6-7 weeks

---

## Implementation Strategy

### Week 1: Foundation

- Complete Phase 1 (Setup) - Day 1
- Complete Phase 2 (Foundational) - Days 2-5

### Week 2-3: MVP (US1 + US2)

- Complete Phase 3 (US1: Create Poll) - Days 6-10
- Complete Phase 4 (US2: Vote & Results) - Days 11-15

### Week 4: US3 + Initial Testing

- Complete Phase 5 (US3: Visibility Control) - Days 16-18
- Begin Phase 8 testing and optimization - Days 19-20

### Week 5: US4 + US5

- Complete Phase 6 (US4: Dashboard) - Days 21-23
- Complete Phase 7 (US5: Poll Management) - Days 24-25

### Week 6: Polish & Deploy

- Complete Phase 8 (Polish) - Days 26-30
- Production deployment and monitoring

---

## Quality Gates

Each phase must meet these criteria before moving to next phase:

**Phase 1**:

- ✓ `npm run dev` starts without errors
- ✓ `npm test` runs successfully
- ✓ ESLint and TypeScript pass

**Phase 2**:

- ✓ All migrations apply successfully
- ✓ TypeScript types generated
- ✓ Supabase clients connect
- ✓ Unit tests for utilities pass

**Phase 3 (US1)**:

- ✓ Creator can register/login
- ✓ Poll creation form validates correctly
- ✓ Shareable link works
- ✓ Countdown timer displays
- ✓ Deadline enforcement blocks votes after expiry
- ✓ 80%+ test coverage for US1 code

**Phase 4 (US2)**:

- ✓ Anonymous voting works
- ✓ One-vote constraint enforced
- ✓ Results display correctly
- ✓ Real-time updates work
- ✓ 80%+ test coverage for US2 code

**Phase 5-7 (US3-US5)**:

- ✓ Each user story independently testable
- ✓ All acceptance scenarios pass
- ✓ 80%+ test coverage per story

**Phase 8**:

- ✓ All E2E tests pass
- ✓ Performance benchmarks met
- ✓ Security audit clean
- ✓ Production deployment successful

---

**Ready to implement! Start with Phase 1 (Setup) and follow the dependency order.** 🚀
