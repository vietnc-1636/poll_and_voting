# Research: Deadline-Based Poll & Voting System

**Purpose**: Document technology choices, best practices, and architectural decisions for implementing a poll & voting system with Next.js, TypeScript, and Supabase.

**Phase**: Phase 0 - Outline & Research  
**Date**: 2025-12-18

## Technology Stack Decisions

### 1. Next.js 14 App Router (Unified Frontend/Backend)

**Decision**: Use Next.js 14+ with App Router for both frontend and backend functionality in a single codebase.

**Rationale**:

- **Unified Codebase**: Eliminates need for separate frontend/backend repos, reducing deployment complexity
- **Server Components**: React Server Components provide optimal performance for poll display pages (no hydration needed)
- **API Routes**: Built-in API route handlers (`app/api`) provide RESTful backend without separate Express server
- **Type Safety**: Full TypeScript support across client and server code with shared types
- **Built-in Optimizations**: Automatic code splitting, image optimization, font optimization out of the box
- **Edge Ready**: Deploy API routes to edge network for low-latency vote submissions globally

**Alternatives Considered**:

- **Separate React + Express**: Rejected due to increased deployment complexity, CORS configuration, and lack of type sharing
- **Next.js Pages Router**: Rejected because App Router provides better performance with Server Components and improved routing
- **Remix**: Rejected due to less mature ecosystem and fewer Supabase integration examples

**Best Practices**:

- Use Server Components by default, Client Components (`'use client'`) only when needed (forms, real-time updates)
- Implement Route Handlers for all API endpoints under `/app/api`
- Use Route Groups `(auth)`, `(dashboard)` to organize routes without affecting URL structure
- Leverage Next.js middleware for authentication checks and rate limiting
- Enable Incremental Static Regeneration (ISR) for public poll pages with 10-second revalidation

**References**:

- [Next.js App Router Documentation](https://nextjs.org/docs/app)
- [Server Components Patterns](https://nextjs.org/docs/app/building-your-application/rendering/server-components)

---

### 2. Supabase (PostgreSQL + Real-time + Auth)

**Decision**: Use Supabase as the complete backend platform (database, authentication, real-time subscriptions, edge functions).

**Rationale**:

- **PostgreSQL Foundation**: Enterprise-grade relational database with ACID guarantees for vote integrity
- **Row Level Security (RLS)**: Database-level access control enforces authorization at data layer, impossible to bypass
- **Real-time Subscriptions**: Built-in WebSocket support for live vote result updates without custom WebSocket server
- **Supabase Auth**: Complete authentication system with email/password, OAuth (Google, GitHub), and JWT token management
- **Edge Functions**: Deploy serverless functions for scheduled tasks (deadline enforcement) without managing infrastructure
- **PostgREST API**: Auto-generated REST API from database schema, but we'll use Supabase JS client for type safety
- **Connection Pooling**: Pgbouncer built-in for handling 100+ concurrent connections efficiently

**Alternatives Considered**:

- **MongoDB + Express**: Rejected because relational data model (polls have choices, votes reference choices) fits better in SQL; lacks RLS
- **Firebase**: Rejected due to limited SQL query capabilities, less flexible access control than RLS
- **Self-hosted PostgreSQL + Socket.io**: Rejected due to increased operational burden (scaling, backups, security patches)

**Best Practices**:

- Define all database schema in migration files (`supabase/migrations/`) for version control
- Use RLS policies for all data access control, never expose database credentials to client
- Leverage database triggers for immutable audit trails (vote timestamps, prevent updates)
- Create materialized views for expensive aggregate queries (vote counts per choice)
- Use `timestamptz` for all timestamps (UTC storage, automatic timezone conversion)
- Implement database-level CHECK constraints for business rules (2-10 choices, future deadlines)
- Use composite indexes on frequently queried columns: `(poll_id, voter_identifier)`, `(poll_id, deadline)`

**References**:

- [Supabase RLS Guide](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL Triggers Best Practices](https://www.postgresql.org/docs/current/plpgsql-trigger.html)
- [Supabase Real-time](https://supabase.com/docs/guides/realtime)

---

### 3. TypeScript for Full-Stack Type Safety

**Decision**: Use TypeScript 5.3+ throughout the entire codebase with strict mode enabled.

**Rationale**:

- **End-to-End Type Safety**: Shared types between database schema, API routes, and frontend components
- **Compile-Time Error Detection**: Catch type mismatches before runtime (wrong vote payload structure, missing poll fields)
- **Better IDE Support**: Autocomplete, refactoring, and inline documentation improve developer productivity
- **Database Type Generation**: Supabase CLI can generate TypeScript types directly from database schema
- **Reduced Runtime Errors**: Strict null checks prevent undefined/null reference errors common in voting systems

**Alternatives Considered**:

- **JavaScript with JSDoc**: Rejected because type checking is optional and less reliable than TypeScript
- **Flow**: Rejected due to declining community support and less seamless Next.js integration

**Best Practices**:

- Enable `strict: true` in tsconfig.json (strict null checks, no implicit any)
- Generate database types with `supabase gen types typescript` and commit to version control
- Use Zod for runtime validation (complements TypeScript compile-time checks)
- Define shared types in `lib/types/` for reuse across client and server
- Use `satisfies` operator to ensure type correctness without losing inference
- Avoid `any` type; use `unknown` and type guards when dealing with external data

**References**:

- [TypeScript Strict Mode](https://www.typescriptlang.org/tsconfig#strict)
- [Supabase TypeScript Support](https://supabase.com/docs/guides/api/generating-types)

---

### 4. Zod for Runtime Validation

**Decision**: Use Zod for schema validation of all API request payloads and form inputs.

**Rationale**:

- **Runtime Safety**: TypeScript only validates at compile time; Zod validates actual runtime data from users
- **Type Inference**: Zod schemas automatically infer TypeScript types, no duplicate definitions
- **Error Messages**: Detailed validation errors for each field (min/max length, required fields, date formats)
- **Integration**: Works seamlessly with React Hook Form for client-side validation

**Alternatives Considered**:

- **Joi**: Rejected because Zod has better TypeScript integration and type inference
- **Yup**: Rejected due to larger bundle size and less ergonomic API for TypeScript
- **Manual Validation**: Rejected because error-prone and requires writing custom error messages

**Best Practices**:

- Define Zod schemas in `lib/validations/` directory, one file per entity
- Use `.safeParse()` in API routes to return validation errors instead of throwing
- Share schemas between client and server for consistent validation
- Use Zod transforms for data normalization (trim strings, parse dates)
- Combine with React Hook Form using `@hookform/resolvers/zod` for form validation

**Example Schema**:

```typescript
import { z } from "zod";

export const createPollSchema = z.object({
  question: z.string().min(10).max(500),
  choices: z.array(z.string().min(1).max(200)).min(2).max(10),
  deadline: z
    .string()
    .datetime()
    .refine((date) => new Date(date) > new Date(), {
      message: "Deadline must be in the future",
    }),
  visibilityMode: z.enum(["hidden", "live", "creator-only"]),
});

export type CreatePollInput = z.infer<typeof createPollSchema>;
```

**References**:

- [Zod Documentation](https://zod.dev/)
- [React Hook Form with Zod](https://react-hook-form.com/get-started#SchemaValidation)

---

### 5. Browser Fingerprinting for Anonymous Vote Tracking

**Decision**: Use FingerprintJS (open-source version) combined with session tokens to track anonymous voters.

**Rationale**:

- **One-Vote Enforcement**: Prevents users from voting multiple times on same poll by tracking browser identity
- **No Account Required**: Anonymous voters don't need to create accounts, reducing friction
- **More Reliable than IP**: IP addresses change (mobile networks, VPNs), fingerprints are more stable
- **Privacy-Friendly**: Fingerprints are hashed before storage, not personally identifiable

**Alternatives Considered**:

- **IP Address Only**: Rejected because easily bypassed with VPNs, multiple users share same IP in offices
- **Cookies Only**: Rejected because easily cleared by users, doesn't work in incognito mode
- **Device ID APIs**: Rejected because not supported in all browsers, privacy concerns

**Best Practices**:

- Combine fingerprint with session token stored in `httpOnly` cookie for two-factor tracking
- Hash fingerprints with salt before storing in database (prevents fingerprint enumeration)
- Fallback to IP address if fingerprinting fails (privacy-focused browsers may block)
- Store fingerprint hash in `vote_sessions` table, not in votes table (normalization)
- Set session token expiration to 30 days (balance between security and UX)

**Implementation**:

```typescript
import FingerprintJS from "@fingerprintjs/fingerprintjs";

export async function getVoterIdentifier(): Promise<string> {
  const fp = await FingerprintJS.load();
  const result = await fp.get();
  const sessionToken = getCookie("voter_session") || generateToken();

  // Combine fingerprint + session for stronger tracking
  return hashIdentifier(`${result.visitorId}:${sessionToken}`);
}
```

**References**:

- [FingerprintJS Open Source](https://github.com/fingerprintjs/fingerprintjs)
- [Browser Fingerprinting Best Practices](https://fingerprintjs.com/blog/browser-fingerprinting-techniques/)

---

### 6. React Query for Client-Side State Management

**Decision**: Use TanStack Query (React Query) v5 for server state management (polls, votes, results).

**Rationale**:

- **Automatic Caching**: Reduces unnecessary API calls, improves performance
- **Real-time Sync**: Integrates with Supabase real-time for automatic cache updates
- **Optimistic Updates**: Vote submissions feel instant with optimistic UI updates
- **Background Refetching**: Keeps data fresh without user interaction
- **Error Handling**: Built-in retry logic and error state management

**Alternatives Considered**:

- **Redux Toolkit**: Rejected because overkill for server state, requires more boilerplate
- **SWR**: Rejected because React Query has better TypeScript support and more features (mutations, infinite queries)
- **Context + useState**: Rejected because no caching, requires manual refetch logic

**Best Practices**:

- Define query keys in centralized `queryKeys.ts` file for consistency
- Use `useMutation` for vote submissions with optimistic updates
- Integrate Supabase real-time subscriptions with `queryClient.setQueryData()` for automatic updates
- Configure stale time to 10 seconds for poll data (matches ISR revalidation)
- Enable retry with exponential backoff for transient network errors

**Example Usage**:

```typescript
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export function usePoll(pollId: string) {
  return useQuery({
    queryKey: ["polls", pollId],
    queryFn: () => fetchPoll(pollId),
    staleTime: 10000, // 10 seconds
  });
}

export function useVoteMutation(pollId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (choiceId: string) => submitVote(pollId, choiceId),
    onMutate: async (choiceId) => {
      // Optimistic update
      await queryClient.cancelQueries({ queryKey: ["polls", pollId] });
      const previous = queryClient.getQueryData(["polls", pollId]);
      queryClient.setQueryData(["polls", pollId], (old) => ({
        ...old,
        userVote: choiceId,
      }));
      return { previous };
    },
    onError: (err, choiceId, context) => {
      // Rollback on error
      queryClient.setQueryData(["polls", pollId], context.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["polls", pollId] });
    },
  });
}
```

**References**:

- [TanStack Query Documentation](https://tanstack.com/query/latest/docs/react/overview)
- [Optimistic Updates Guide](https://tanstack.com/query/latest/docs/react/guides/optimistic-updates)

---

### 7. Tailwind CSS + shadcn/ui for Styling

**Decision**: Use Tailwind CSS 3+ with shadcn/ui component library for UI development.

**Rationale**:

- **Utility-First**: Rapid UI development without context switching to CSS files
- **Consistency**: Design tokens (colors, spacing, typography) enforced via Tailwind config
- **shadcn/ui**: Copy-paste component library (not npm dependency) built with Radix UI for accessibility
- **Dark Mode**: Built-in dark mode support with `class` strategy
- **Performance**: Unused styles purged in production build (small CSS bundle)

**Alternatives Considered**:

- **Material-UI**: Rejected due to larger bundle size, opinionated design system
- **Chakra UI**: Rejected because runtime CSS-in-JS impacts performance
- **Plain CSS Modules**: Rejected because more verbose, lacks design token system

**Best Practices**:

- Use shadcn/ui components for forms, buttons, dialogs (accessible by default)
- Customize Tailwind config colors to match brand (keep default spacing/typography scales)
- Use `@apply` sparingly (only for repeated complex utility combinations)
- Enable JIT mode for faster development builds
- Use `clsx` or `cn()` helper for conditional classes

**References**:

- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [shadcn/ui](https://ui.shadcn.com/)

---

### 8. Jest + React Testing Library + Playwright

**Decision**: Use Jest for unit tests, React Testing Library for component tests, Playwright for E2E tests.

**Rationale**:

- **Jest**: Fast unit testing with excellent TypeScript support, built-in mocking
- **React Testing Library**: Tests components from user perspective (avoids implementation details)
- **Playwright**: Cross-browser E2E tests (Chromium, Firefox, WebKit) with automatic waiting
- **Coverage**: Jest can generate code coverage reports to verify 80% threshold

**Alternatives Considered**:

- **Cypress**: Rejected because Playwright has better cross-browser support and faster execution
- **Vitest**: Rejected because Jest has better Next.js integration and more mature ecosystem
- **Enzyme**: Rejected because encourages testing implementation details, not user behavior

**Best Practices**:

- Write unit tests for utility functions (validation, fingerprinting, timezone conversions)
- Write component tests for forms and UI interactions (vote submission, poll creation)
- Write E2E tests for critical flows (create poll → share link → vote → verify results)
- Use `@testing-library/user-event` for realistic user interactions in component tests
- Mock Supabase client in unit/component tests, use real Supabase in E2E (separate test project)
- Run E2E tests in CI against preview deployments (not production)

**Test Coverage Targets** (per Constitution):

- Overall: 80% code coverage
- Critical paths: 100% coverage for vote submission, deadline enforcement, one-vote constraint
- Integration tests: API routes, database triggers, RLS policies

**References**:

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Playwright Documentation](https://playwright.dev/)

---

### 9. Rate Limiting Strategy

**Decision**: Implement rate limiting using Upstash Redis with Next.js middleware for vote submissions and poll creation.

**Rationale**:

- **Upstash Redis**: Serverless Redis with per-request pricing, no idle cost
- **Edge Middleware**: Runs at CDN edge before reaching API routes (blocks malicious requests early)
- **Sliding Window**: More accurate than fixed window, prevents burst attacks
- **Multiple Limits**: Different limits for different actions (10 votes/min, 5 poll creations/hr)

**Alternatives Considered**:

- **In-Memory Rate Limiting**: Rejected because doesn't work in serverless environments (stateless)
- **Database-Based**: Rejected because adds latency to every request, database becomes bottleneck
- **Cloudflare Rate Limiting**: Rejected because requires Cloudflare proxy, not portable

**Implementation Approach**:

```typescript
// middleware.ts
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, "1 m"), // 10 requests per minute
  analytics: true,
});

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/polls")) {
    const ip = request.ip ?? "127.0.0.1";
    const { success, limit, remaining } = await ratelimit.limit(ip);

    if (!success) {
      return new Response("Too Many Requests", { status: 429 });
    }
  }

  return NextResponse.next();
}
```

**Rate Limits** (per Constitution):

- Vote submissions: 10 votes per IP per minute
- Poll creation: 5 polls per user per hour
- Poll updates: 20 updates per user per hour
- Results viewing: 100 requests per IP per minute (read-heavy, more lenient)

**References**:

- [Upstash Rate Limiting](https://upstash.com/docs/redis/features/ratelimiting)
- [Next.js Middleware](https://nextjs.org/docs/app/building-your-application/routing/middleware)

---

## Architecture Patterns

### Supabase Row Level Security (RLS) Policies

RLS policies enforce data access control at the database layer, ensuring security even if application code is compromised.

**Poll Access Policies**:

```sql
-- Anyone can read polls (public polls)
CREATE POLICY "Polls are viewable by everyone"
  ON polls FOR SELECT
  USING (true);

-- Only authenticated users can create polls
CREATE POLICY "Authenticated users can create polls"
  ON polls FOR INSERT
  WITH CHECK (auth.uid() = creator_id);

-- Only poll creator can update their own polls
CREATE POLICY "Poll creators can update own polls"
  ON polls FOR UPDATE
  USING (auth.uid() = creator_id)
  WITH CHECK (
    -- Prevent deadline extension after first vote
    (first_vote_at IS NULL OR deadline = OLD.deadline)
    -- Prevent visibility mode change after first vote
    AND (first_vote_at IS NULL OR visibility_mode = OLD.visibility_mode)
  );
```

**Vote Access Policies**:

```sql
-- Voters can only see vote results based on visibility mode
CREATE POLICY "Vote results visible based on poll settings"
  ON votes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM polls p
      WHERE p.id = votes.poll_id
      AND (
        -- Creator-only: only creator can see votes
        (p.visibility_mode = 'creator-only' AND p.creator_id = auth.uid())
        -- Hidden: no one sees votes until deadline passed
        OR (p.visibility_mode = 'hidden' AND NOW() > p.deadline)
        -- Live: everyone sees votes after voting
        OR (p.visibility_mode = 'live' AND EXISTS (
          SELECT 1 FROM votes v2
          WHERE v2.poll_id = p.id
          AND v2.voter_identifier = current_setting('app.voter_identifier')
        ))
      )
    )
  );

-- Anyone can insert a vote (one per identifier enforced by unique constraint)
CREATE POLICY "Anyone can vote once"
  ON votes FOR INSERT
  WITH CHECK (
    -- Poll must not be expired
    EXISTS (
      SELECT 1 FROM polls p
      WHERE p.id = votes.poll_id
      AND NOW() < p.deadline
    )
  );
```

---

### Database Triggers for Vote Integrity

Triggers enforce business rules at the database layer, guaranteeing consistency.

**Prevent Vote Updates/Deletes**:

```sql
CREATE FUNCTION prevent_vote_changes()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Votes cannot be modified or deleted';
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_vote_updates
  BEFORE UPDATE ON votes
  FOR EACH ROW EXECUTE FUNCTION prevent_vote_changes();

CREATE TRIGGER prevent_vote_deletes
  BEFORE DELETE ON votes
  FOR EACH ROW EXECUTE FUNCTION prevent_vote_changes();
```

**Update Poll First Vote Timestamp**:

```sql
CREATE FUNCTION update_poll_first_vote()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE polls
  SET first_vote_at = NOW()
  WHERE id = NEW.poll_id
  AND first_vote_at IS NULL;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_first_vote_timestamp
  AFTER INSERT ON votes
  FOR EACH ROW EXECUTE FUNCTION update_poll_first_vote();
```

---

### Real-Time Result Updates

Use Supabase real-time subscriptions to push vote updates to all connected clients.

**Server-Side Setup** (Next.js API route):

```typescript
// app/api/polls/[id]/subscribe/route.ts
import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient();

  // Subscribe to vote inserts for this poll
  const channel = supabase
    .channel(`poll:${params.id}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "votes",
        filter: `poll_id=eq.${params.id}`,
      },
      (payload) => {
        // Broadcast aggregated results (not individual votes)
        broadcastResults(params.id);
      }
    )
    .subscribe();

  // Keep connection alive
  return new Response(null, { status: 200 });
}
```

**Client-Side Subscription** (React component):

```typescript
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

export function useRealtimeResults(pollId: string) {
  const queryClient = useQueryClient();
  const supabase = createClient();

  useEffect(() => {
    const channel = supabase
      .channel(`poll:${pollId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "votes",
          filter: `poll_id=eq.${pollId}`,
        },
        () => {
          // Invalidate and refetch results
          queryClient.invalidateQueries({
            queryKey: ["polls", pollId, "results"],
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [pollId, queryClient, supabase]);
}
```

---

## Security Considerations

### CSRF Protection

Next.js provides built-in CSRF protection through:

- SameSite cookies (Lax by default)
- Origin header validation in API routes
- Custom token validation for sensitive operations

**Implementation**:

```typescript
// middleware.ts
export function middleware(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");

    if (origin && new URL(origin).host !== host) {
      return new Response("Forbidden", { status: 403 });
    }
  }

  return NextResponse.next();
}
```

### Input Sanitization

Prevent XSS attacks by sanitizing user-generated content (poll questions, choice text).

**Implementation**:

```typescript
import DOMPurify from "isomorphic-dompurify";

export function sanitizeInput(input: string): string {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [], // No HTML tags allowed in polls
    ALLOWED_ATTR: [],
  });
}

// Apply in API routes
export async function POST(request: Request) {
  const body = await request.json();
  const sanitized = {
    question: sanitizeInput(body.question),
    choices: body.choices.map(sanitizeInput),
  };
  // Validate and insert...
}
```

### SQL Injection Prevention

Supabase client library uses parameterized queries, making SQL injection impossible.

**Safe Query Examples**:

```typescript
// ✅ SAFE - Parameterized
const { data } = await supabase.from("polls").select("*").eq("id", pollId);

// ❌ UNSAFE - String interpolation (DON'T DO THIS)
const { data } = await supabase.rpc("raw_query", {
  query: `SELECT * FROM polls WHERE id = '${pollId}'`,
});
```

---

## Performance Optimizations

### Database Indexing Strategy

Create indexes for all frequently queried columns to ensure <50ms query times.

```sql
-- Poll lookups by ID (primary key already indexed)
CREATE INDEX idx_polls_creator ON polls(creator_id);
CREATE INDEX idx_polls_deadline ON polls(deadline) WHERE deadline > NOW();

-- Vote uniqueness and counting
CREATE UNIQUE INDEX idx_votes_unique ON votes(poll_id, voter_identifier);
CREATE INDEX idx_votes_poll ON votes(poll_id);
CREATE INDEX idx_votes_timestamp ON votes(created_at);

-- Choice lookups
CREATE INDEX idx_choices_poll ON choices(poll_id);
```

### Materialized Views for Results

Avoid expensive COUNT(\*) queries on every results page load.

```sql
CREATE MATERIALIZED VIEW poll_results AS
SELECT
  v.poll_id,
  v.choice_id,
  c.text AS choice_text,
  COUNT(*) AS vote_count,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (PARTITION BY v.poll_id), 1) AS percentage
FROM votes v
JOIN choices c ON c.id = v.choice_id
GROUP BY v.poll_id, v.choice_id, c.text;

-- Refresh materialized view every 10 seconds (matches ISR revalidation)
CREATE FUNCTION refresh_poll_results()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY poll_results;
END;
$$ LANGUAGE plpgsql;

-- Schedule refresh with pg_cron extension
SELECT cron.schedule('refresh-results', '*/10 * * * *', 'SELECT refresh_poll_results()');
```

### Next.js Caching Strategy

- **Static Generation**: Landing page, auth pages (no dynamic data)
- **ISR (Incremental Static Regeneration)**: Public poll pages, revalidate every 10 seconds
- **Dynamic Rendering**: Dashboard (user-specific data), vote submission (always fresh)
- **React Query Cache**: Client-side caching with 10-second stale time

```typescript
// app/p/[pollId]/page.tsx
export const revalidate = 10; // ISR: revalidate every 10 seconds

export async function generateStaticParams() {
  // Pre-render top 100 most popular polls at build time
  const polls = await getPopularPolls(100);
  return polls.map((poll) => ({ pollId: poll.id }));
}
```

---

## Deployment Strategy

### Vercel Deployment (Recommended)

Next.js application deploys to Vercel with zero configuration.

**Environment Variables**:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxxx...  # Server-only, not exposed to client
UPSTASH_REDIS_REST_URL=https://xxx.upstash.io
UPSTASH_REDIS_REST_TOKEN=Axxx...
```

**Deployment Pipeline**:

1. Push to `main` branch triggers production deployment
2. Feature branches get preview deployments with unique URLs
3. Run E2E tests against preview deployment before merge
4. Database migrations run automatically via Supabase CLI in CI

### Supabase Project Setup

1. Create Supabase project: `npx supabase init`
2. Link to remote project: `npx supabase link --project-ref <ref>`
3. Create migration: `npx supabase migration new <name>`
4. Apply migrations: `npx supabase db push`
5. Generate types: `npx supabase gen types typescript --local > lib/types/database.ts`

---

## Development Workflow

### Local Development Setup

1. Clone repository
2. Install dependencies: `npm install`
3. Copy `.env.local.example` to `.env.local` and fill in Supabase credentials
4. Start Supabase locally: `npx supabase start` (requires Docker)
5. Run database migrations: `npx supabase db reset`
6. Start dev server: `npm run dev`
7. Open `http://localhost:3000`

### Code Quality Tools

- **ESLint**: Lint TypeScript/React code, enforce coding standards
- **Prettier**: Auto-format code on save
- **Husky**: Pre-commit hooks to run linting and tests
- **Commitlint**: Enforce conventional commit messages
- **TypeScript**: Type checking in CI

```json
// package.json scripts
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "type-check": "tsc --noEmit",
    "test": "jest",
    "test:e2e": "playwright test",
    "format": "prettier --write .",
    "prepare": "husky install"
  }
}
```

---

## Summary

All research items have been resolved:

| Research Item      | Decision                   | Rationale                                                 |
| ------------------ | -------------------------- | --------------------------------------------------------- |
| Language/Framework | Next.js 14 + TypeScript    | Unified frontend/backend, Server Components, type safety  |
| Database           | Supabase (PostgreSQL)      | RLS for security, real-time subscriptions, built-in auth  |
| Validation         | Zod                        | Runtime validation, TypeScript inference, detailed errors |
| State Management   | React Query                | Automatic caching, optimistic updates, real-time sync     |
| Styling            | Tailwind CSS + shadcn/ui   | Utility-first, accessible components, small bundle        |
| Testing            | Jest + RTL + Playwright    | Unit, component, E2E testing with 80%+ coverage           |
| Anonymous Tracking | FingerprintJS + Sessions   | One-vote enforcement without requiring accounts           |
| Rate Limiting      | Upstash Redis + Middleware | Edge-based, serverless, sliding window algorithm          |

**No NEEDS CLARIFICATION items remain.** All technical decisions are documented with rationale, alternatives considered, and best practices. Ready to proceed to Phase 1: Data Model and API Contract design.
