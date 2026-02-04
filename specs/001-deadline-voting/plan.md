# Implementation Plan: Deadline-Based Poll & Voting System

**Branch**: `001-deadline-voting` | **Date**: 2025-12-18 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-deadline-voting/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Build a deadline-based poll and voting system where poll creators can create questions with multiple choices and set deadlines, participants vote once via shareable links, and results display in real-time based on visibility configuration (hidden/live/creator-only). The system enforces vote integrity, strict deadline adherence, and handles concurrent voting traffic efficiently.

**Technical Approach**: Full-stack TypeScript application using Next.js 14+ (App Router) for unified frontend/backend, Supabase for PostgreSQL database with real-time subscriptions, and built-in API routes for RESTful endpoints. Leverages Supabase Auth for poll creator authentication, Row Level Security (RLS) for data access control, and database triggers for deadline enforcement.

## Technical Context

**Language/Version**: TypeScript 5.3+, Node.js 20+ LTS  
**Primary Dependencies**: Next.js 14+ (App Router), React 18+, Supabase Client 2.x, Supabase JS SDK  
**Storage**: Supabase (PostgreSQL 15+) with Row Level Security, Real-time subscriptions  
**Testing**: Jest 29+ for unit tests, React Testing Library, Playwright for E2E tests  
**Target Platform**: Web browsers (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+), Node.js server
**Project Type**: Web application (Next.js full-stack - single codebase for frontend and backend)  
**Performance Goals**: <500ms API response time, support 100 concurrent voters per poll, <2s real-time result updates  
**Constraints**: <200ms p95 for vote submission, browser-based (no native mobile apps), UTC timezone handling  
**Scale/Scope**: Support 10,000 active polls, 100,000 total votes, 1,000 poll creators, browser fingerprinting for anonymous voters

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

### Principle I: Vote Integrity (NON-NEGOTIABLE) ✅ PASS

- **Implementation**: Supabase unique constraint on (poll_id, voter_identifier), database triggers prevent vote modification
- **Audit Trail**: Votes table with immutable records (no UPDATE/DELETE permissions), timestamps automatically set
- **Application Layer**: Next.js API routes validate one-vote-per-session before Supabase insert
- **Compliance**: Fully aligned - database constraints guarantee integrity even if application layer bypassed

### Principle II: Deadline Enforcement ✅ PASS

- **Implementation**: PostgreSQL triggers check deadline on vote INSERT, Supabase Edge Functions for scheduled closure
- **Timezone Handling**: Store all timestamps as `timestamptz` (UTC), Next.js frontend converts to user timezone
- **No Grace Periods**: Database-level CHECK constraint rejects votes where `now() > poll.deadline`
- **Lock Configuration**: RLS policy prevents poll updates after `first_vote_at IS NOT NULL`
- **Compliance**: Fully aligned - database enforces deadlines independently of application logic

### Principle III: Real-Time Result Visibility Control ✅ PASS

- **Implementation**: Supabase Real-time subscriptions for live results, RLS policies enforce visibility rules
- **Three Modes**: RLS policies dynamically show/hide vote counts based on `visibility_mode` and `deadline_passed` status
- **Configuration Lock**: Database trigger prevents visibility mode changes after first vote timestamp set
- **Compliance**: Fully aligned - RLS ensures visibility rules apply at data access layer

### Principle IV: Access Control & Privacy ✅ PASS

- **Authentication**: Supabase Auth for poll creators (email/password + OAuth providers)
- **Anonymous Voting**: Browser fingerprint (FingerprintJS) + session tokens stored in Supabase
- **Public Polls**: Shareable UUID links, no authentication required to vote
- **Privacy**: RLS policies hide individual voter identities by default, aggregate only in views
- **Compliance**: Fully aligned - Supabase Auth + RLS provides granular access control

### Principle V: Data Validation & Error Handling ✅ PASS

- **Implementation**: Zod schemas validate all inputs in Next.js API routes before database operations
- **Database Constraints**: CHECK constraints on poll (2-10 choices, non-null question, future deadline)
- **Client Validation**: React Hook Form + Zod for immediate feedback on poll creation form
- **Error Responses**: Structured error objects with field-level messages returned from API routes
- **Compliance**: Fully aligned - validation at client, API, and database layers

### Principle VI: Performance & Scalability ✅ PASS

- **Concurrency**: Supabase connection pooling (100+ concurrent connections), optimistic locking for vote inserts
- **Indexing**: B-tree indexes on (poll_id, voter_identifier), (poll_id, deadline), (creator_id, created_at)
- **Caching**: Next.js ISR for public poll pages (revalidate every 10s), React Query for client-side caching
- **Query Optimization**: Materialized views for result aggregation, avoid N+1 with RLS policy optimization
- **Response Times**: Supabase PostgREST provides <50ms database queries, Next.js API routes add <100ms
- **Compliance**: Fully aligned - architecture supports 100+ concurrent voters with <500ms responses

### Security & Data Integrity ✅ PASS

- **CSRF Protection**: Next.js built-in CSRF protection via SameSite cookies and origin validation
- **Rate Limiting**: Supabase Edge Functions with Upstash Redis for rate limiting (10 votes/IP/min, 5 polls/user/hr)
- **Input Sanitization**: DOMPurify for user-generated content, Zod strips unknown fields
- **SQL Injection Prevention**: Supabase client uses parameterized queries exclusively
- **Authentication**: Supabase JWT tokens with 24-hour expiry, refresh token rotation
- **Authorization**: RLS policies verify poll ownership before updates/deletes
- **Compliance**: Fully aligned - Supabase + Next.js provide security best practices by default

### Quality Standards ✅ PASS

- **Test Coverage**: Jest configured for 80% coverage threshold, unit tests for all business logic
- **Integration Tests**: Playwright E2E tests for vote submission, deadline expiration, result visibility flows
- **Code Review**: GitHub PRs required with at least 1 approval before merge
- **Documentation**: OpenAPI spec generated from Next.js routes, README with setup steps
- **Error Logging**: Supabase error logs + Sentry integration for exception tracking with context
- **Compliance**: Fully aligned - testing and documentation standards met

**GATE STATUS**: ✅ ALL CHECKS PASSED - Proceed to Phase 0 Research

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
poll_and_voting/
├── app/                          # Next.js 14 App Router
│   ├── (auth)/                   # Auth route group
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/              # Authenticated creator routes
│   │   └── polls/
│   │       ├── page.tsx          # My Polls dashboard
│   │       ├── new/              # Create poll form
│   │       └── [id]/             # Poll management/results
│   ├── p/                        # Public poll voting
│   │   └── [pollId]/
│   │       └── page.tsx          # Voting interface
│   ├── api/                      # API routes
│   │   ├── polls/
│   │   │   ├── route.ts          # POST /api/polls (create)
│   │   │   └── [id]/
│   │   │       ├── route.ts      # GET/PATCH/DELETE
│   │   │       └── vote/
│   │   │           └── route.ts  # POST /api/polls/:id/vote
│   │   └── auth/
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # Landing page
├── components/
│   ├── ui/                       # Reusable UI components
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   └── Card.tsx
│   ├── poll/
│   │   ├── PollForm.tsx          # Create/edit poll form
│   │   ├── VotingInterface.tsx   # Vote submission UI
│   │   ├── ResultsDisplay.tsx    # Results visualization
│   │   └── CountdownTimer.tsx    # Deadline countdown
│   └── dashboard/
│       └── PollList.tsx          # Dashboard poll list
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Supabase browser client
│   │   ├── server.ts             # Supabase server client
│   │   └── auth.ts               # Auth helpers
│   ├── validations/
│   │   ├── poll.schema.ts        # Zod schemas for polls
│   │   └── vote.schema.ts        # Zod schemas for votes
│   ├── utils/
│   │   ├── fingerprint.ts        # Browser fingerprinting
│   │   ├── timezone.ts           # Timezone conversion helpers
│   │   └── rate-limit.ts         # Rate limiting utilities
│   └── types/
│       ├── poll.ts               # TypeScript types
│       └── vote.ts
├── supabase/
│   ├── migrations/               # Database migrations
│   │   ├── 001_create_polls.sql
│   │   ├── 002_create_votes.sql
│   │   ├── 003_create_rls_policies.sql
│   │   └── 004_create_triggers.sql
│   ├── functions/                # Supabase Edge Functions
│   │   └── close-expired-polls/
│   └── seed.sql                  # Test data
├── __tests__/
│   ├── unit/
│   │   ├── lib/
│   │   └── components/
│   ├── integration/
│   │   └── api/
│   └── e2e/
│       ├── poll-creation.spec.ts
│       ├── voting-flow.spec.ts
│       └── deadline-enforcement.spec.ts
├── public/                       # Static assets
├── .env.local.example            # Environment variables template
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
├── jest.config.js
├── playwright.config.ts
└── package.json
```

**Structure Decision**: Next.js 14 App Router architecture with unified frontend/backend codebase. The `/app` directory uses route groups for organization: `(auth)` for authentication pages, `(dashboard)` for creator-only routes, `/p` for public poll access. API routes under `/app/api` handle all backend logic. Supabase migrations and Edge Functions live in `/supabase` directory. This structure follows Next.js conventions while maintaining clear separation between public, authenticated, and API concerns.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

**No Violations**: All constitutional principles are satisfied by the chosen technology stack without requiring additional complexity or architectural compromises.
