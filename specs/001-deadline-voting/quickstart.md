# Quickstart Guide: Deadline-Based Poll & Voting System

**Purpose**: Get the development environment set up and running in under 10 minutes.

**Tech Stack**: Next.js 14, TypeScript, Supabase, Tailwind CSS  
**Prerequisites**: Node.js 20+, npm 10+, Docker (for local Supabase), Git

## Quick Start (3 Steps)

```bash
# 1. Clone and install dependencies
git clone <repository-url>
cd poll_and_voting
npm install

# 2. Set up Supabase locally
npx supabase start

# 3. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

---

## Detailed Setup

### 1. Prerequisites Installation

#### Node.js & npm

```bash
# Check versions
node --version  # Should be v20.0.0 or higher
npm --version   # Should be v10.0.0 or higher

# Install via nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20
nvm use 20
```

#### Docker Desktop

Download and install from [docker.com](https://www.docker.com/products/docker-desktop/)

```bash
# Verify installation
docker --version
```

#### Supabase CLI

```bash
# Install Supabase CLI
npm install -g supabase

# Verify installation
supabase --version
```

---

### 2. Project Setup

#### Clone Repository

```bash
git clone <repository-url>
cd poll_and_voting
```

#### Install Dependencies

```bash
npm install
```

This installs:

- Next.js 14 (React framework)
- TypeScript (type safety)
- Supabase client libraries
- Tailwind CSS (styling)
- React Query (state management)
- Zod (validation)
- Jest & Playwright (testing)

---

### 3. Supabase Local Development

#### Initialize Supabase

```bash
# Start Supabase containers (PostgreSQL, Auth, API, Studio)
npx supabase start
```

This command:

- Downloads Supabase Docker images (first time only)
- Starts PostgreSQL database on `localhost:54322`
- Starts Supabase Studio on `http://localhost:54323`
- Starts API server on `http://localhost:54321`
- Outputs API URL, anon key, and service role key

**Save these credentials** - you'll need them in `.env.local`.

#### Expected Output

```
Started supabase local development setup.

         API URL: http://localhost:54321
     GraphQL URL: http://localhost:54321/graphql/v1
          DB URL: postgresql://postgres:postgres@localhost:54322/postgres
      Studio URL: http://localhost:54323
    Inbucket URL: http://localhost:54324
      JWT secret: super-secret-jwt-token-with-at-least-32-characters-long
        anon key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
service_role key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

#### Apply Database Migrations

```bash
# Run all migrations to create tables, triggers, RLS policies
npx supabase db reset

# Or apply migrations incrementally
npx supabase db push
```

This creates:

- `polls`, `choices`, `votes`, `vote_sessions` tables
- RLS policies for access control
- Database triggers for vote integrity
- Materialized views for performance
- Sample seed data (optional)

---

### 4. Environment Configuration

Create `.env.local` file in project root:

```bash
cp .env.local.example .env.local
```

Update `.env.local` with Supabase credentials from `supabase start` output:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Upstash Redis (for rate limiting - optional in development)
# Leave commented out for development (rate limiting disabled)
# UPSTASH_REDIS_REST_URL=https://xxx.upstash.io
# UPSTASH_REDIS_REST_TOKEN=Axxx...
```

**Security Note**: Never commit `.env.local` to Git. It's already in `.gitignore`.

---

### 5. Generate TypeScript Types

Generate TypeScript types from database schema:

```bash
npx supabase gen types typescript --local > lib/types/database.ts
```

This creates type-safe interfaces for all database tables, matching your Supabase schema exactly.

**Run this command after any database schema changes.**

---

### 6. Start Development Server

```bash
npm run dev
```

The application will be available at:

- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **API**: [http://localhost:3000/api](http://localhost:3000/api)
- **Supabase Studio**: [http://localhost:54323](http://localhost:54323) (database admin UI)

**Hot Reload**: Changes to code automatically reload the page.

---

## Development Workflow

### File Structure Overview

```
poll_and_voting/
├── app/                    # Next.js App Router
│   ├── page.tsx           # Landing page
│   ├── (auth)/            # Auth pages (login, register)
│   ├── (dashboard)/       # Creator dashboard
│   ├── p/[pollId]/        # Public poll voting pages
│   └── api/               # API routes
├── components/            # React components
├── lib/                   # Utilities, types, Supabase client
├── supabase/              # Database migrations, Edge Functions
├── __tests__/             # Jest & Playwright tests
└── public/                # Static assets
```

### Common Development Tasks

#### Create a New Database Migration

```bash
npx supabase migration new add_poll_description_field
```

Edit the generated file in `supabase/migrations/`, then apply:

```bash
npx supabase db reset  # Resets local DB and applies all migrations
```

#### Regenerate TypeScript Types

```bash
npx supabase gen types typescript --local > lib/types/database.ts
```

#### View Database in Supabase Studio

```bash
# Open in browser
open http://localhost:54323
```

Navigate to:

- **Table Editor**: View/edit data
- **SQL Editor**: Run custom queries
- **Authentication**: Manage test users
- **Logs**: View real-time database logs

#### Seed Test Data

```bash
# Run seed script
npx supabase db reset --seed

# Or manually via psql
psql postgresql://postgres:postgres@localhost:54322/postgres -f supabase/seed.sql
```

#### Run Tests

```bash
# Unit tests
npm test

# E2E tests (requires dev server running)
npm run test:e2e

# Test coverage report
npm test -- --coverage
```

#### Lint and Format Code

```bash
# Lint TypeScript/React code
npm run lint

# Auto-fix linting issues
npm run lint -- --fix

# Format all files with Prettier
npm run format
```

---

## Debugging

### View Supabase Logs

```bash
# Tail PostgreSQL logs
npx supabase logs db

# Tail API logs
npx supabase logs api

# All logs
npx supabase logs
```

### Inspect Database

```bash
# Connect via psql
psql postgresql://postgres:postgres@localhost:54322/postgres

# Run queries
SELECT * FROM polls;
SELECT * FROM votes WHERE poll_id = '<poll-id>';
```

### Next.js Error Debugging

- Errors appear in terminal where `npm run dev` is running
- Browser console shows client-side errors
- Add `console.log()` statements in Server Components (logs appear in terminal)
- Add `console.log()` in Client Components (logs appear in browser console)

### Supabase Client Debugging

Enable debug logging in Supabase client:

```typescript
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(url, key, {
  auth: {
    debug: true, // Logs auth events to console
  },
});
```

---

## Testing

### Unit Tests (Jest + React Testing Library)

```bash
# Run all unit tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run specific test file
npm test -- lib/validations/poll.schema.test.ts

# Generate coverage report
npm test -- --coverage
```

### E2E Tests (Playwright)

```bash
# Install Playwright browsers (first time only)
npx playwright install

# Run E2E tests
npm run test:e2e

# Run E2E tests in UI mode (interactive)
npx playwright test --ui

# Run specific test
npx playwright test __tests__/e2e/voting-flow.spec.ts

# Debug E2E test
npx playwright test --debug
```

### Test Database

Tests use a separate Supabase test project to avoid polluting development data:

```bash
# Reset test database before running tests
npx supabase db reset --test
```

---

## Production Deployment

### Deploy to Vercel (Recommended)

#### 1. Create Supabase Production Project

```bash
# Visit https://app.supabase.com
# Create new project
# Wait for provisioning (2-3 minutes)
```

#### 2. Run Migrations on Production Database

```bash
# Link to production project
npx supabase link --project-ref <your-project-ref>

# Push migrations
npx supabase db push
```

#### 3. Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Follow prompts to link project
```

#### 4. Set Environment Variables in Vercel

In Vercel dashboard, add environment variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_APP_URL` (your Vercel domain)
- `UPSTASH_REDIS_REST_URL` (create Upstash account)
- `UPSTASH_REDIS_REST_TOKEN`

#### 5. Redeploy

```bash
vercel --prod
```

---

## Troubleshooting

### Supabase Won't Start

**Error**: `Error: Docker not found`

- **Solution**: Install Docker Desktop and ensure it's running

**Error**: `Port 54321 already in use`

- **Solution**: Stop other Supabase instances: `npx supabase stop`

### Next.js Build Errors

**Error**: `Module not found: Can't resolve '@/lib/supabase/client'`

- **Solution**: Check `tsconfig.json` has correct `paths` mapping
- **Solution**: Restart TypeScript server in VS Code: Cmd+Shift+P → "Restart TypeScript Server"

**Error**: `Type error: Property 'xxx' does not exist on type 'Database'`

- **Solution**: Regenerate types: `npx supabase gen types typescript --local > lib/types/database.ts`

### Database Migration Issues

**Error**: `Migration xxx failed`

- **Solution**: Check SQL syntax in migration file
- **Solution**: Reset database: `npx supabase db reset`

### Authentication Not Working

**Error**: `Invalid JWT token`

- **Solution**: Verify `NEXT_PUBLIC_SUPABASE_ANON_KEY` matches Supabase output
- **Solution**: Clear browser cookies and localStorage

### Vote Submission Fails

**Error**: `duplicate key value violates unique constraint`

- **Solution**: This is expected if user already voted (one-vote constraint working)
- **Solution**: Check `voter_identifier` is being generated correctly

---

## Useful Commands Cheatsheet

```bash
# Development
npm run dev              # Start dev server
npm run build           # Build for production
npm start               # Start production server

# Supabase
npx supabase start      # Start local Supabase
npx supabase stop       # Stop local Supabase
npx supabase status     # Check Supabase status
npx supabase db reset   # Reset database (apply all migrations)
npx supabase db push    # Push migrations to remote
npx supabase db pull    # Pull schema from remote
npx supabase gen types typescript --local > lib/types/database.ts  # Generate types

# Testing
npm test                # Run unit tests
npm run test:e2e        # Run E2E tests
npm test -- --coverage  # Test coverage report

# Code Quality
npm run lint            # Lint code
npm run format          # Format code
npm run type-check      # TypeScript type checking

# Database
psql postgresql://postgres:postgres@localhost:54322/postgres  # Connect to local DB
npx supabase db diff    # Show migration diff
```

---

## Next Steps

After completing quickstart:

1. **Explore the Codebase**

   - Review `app/` directory for Next.js routes
   - Check `lib/supabase/` for database client setup
   - Examine `components/` for reusable UI components

2. **Read Documentation**

   - [spec.md](./spec.md) - Feature requirements
   - [plan.md](./plan.md) - Implementation plan
   - [data-model.md](./data-model.md) - Database schema
   - [contracts/api.md](./contracts/api.md) - API documentation

3. **Start Development**

   - Pick a user story from [spec.md](./spec.md)
   - Create a new branch: `git checkout -b feature/xxx`
   - Write tests first (TDD)
   - Implement feature
   - Submit pull request

4. **Join the Team**
   - Review [constitution.md](../../.specify/memory/constitution.md) for coding standards
   - Set up code review workflow
   - Configure CI/CD pipeline

---

## Support & Resources

### Documentation

- [Next.js Docs](https://nextjs.org/docs)
- [Supabase Docs](https://supabase.com/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [React Query](https://tanstack.com/query/latest/docs/react/overview)

### Community

- [Next.js GitHub Discussions](https://github.com/vercel/next.js/discussions)
- [Supabase Discord](https://discord.supabase.com/)
- [Stack Overflow](https://stackoverflow.com/questions/tagged/nextjs)

### Tools

- [Supabase Studio](http://localhost:54323) - Database admin
- [Next.js Devtools](https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation) - Performance monitoring
- [React DevTools](https://react.dev/learn/react-developer-tools) - Component inspector

---

## Estimated Setup Time

- **Prerequisites Installation**: 5-10 minutes (first time only)
- **Project Setup**: 2 minutes
- **Supabase Initialization**: 3-5 minutes
- **Environment Configuration**: 1 minute
- **Type Generation**: 30 seconds
- **Start Development**: 30 seconds

**Total**: ~10-15 minutes for first-time setup, <3 minutes for subsequent setups.

---

**You're now ready to build the Poll & Voting System!** 🚀

Start the development server with `npm run dev` and open [http://localhost:3000](http://localhost:3000).
