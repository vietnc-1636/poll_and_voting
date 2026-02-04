# Contributing to Poll & Voting System

Thank you for contributing! This guide will help you get started.

## Development Workflow

### 1. Setup Development Environment

```bash
# Fork and clone the repository
git clone <your-fork-url>
cd poll_and_voting

# Install dependencies
npm install

# Set up environment variables
cp .env.local.example .env.local
# Edit .env.local with your credentials

# Run development server
npm run dev
```

### 2. Branch Naming Convention

- `feature/` - New features (e.g., `feature/poll-templates`)
- `fix/` - Bug fixes (e.g., `fix/voting-duplicate`)
- `docs/` - Documentation updates
- `test/` - Test additions/improvements
- `refactor/` - Code refactoring

### 3. Commit Messages

Follow Conventional Commits:

```
feat: add poll template feature
fix: prevent duplicate votes
docs: update API documentation
test: add E2E tests for voting flow
refactor: extract poll creation logic
```

### 4. Code Style

- **TypeScript**: Use strict mode, prefer interfaces over types
- **React**: Functional components with hooks, Server Components by default
- **Naming**: camelCase for variables/functions, PascalCase for components
- **Imports**: Group by external → internal → relative
- **Comments**: Explain **why**, not what

### 5. Testing Requirements

All new features must include:

- **Unit tests**: For utilities and business logic
- **Integration tests**: For API routes
- **E2E tests**: For user flows
- **Minimum 80% code coverage**

```bash
# Run tests before committing
npm test
npm run test:e2e
```

### 6. Pull Request Process

1. **Create feature branch** from `main`
2. **Implement changes** with tests
3. **Run linting and type-check**:
   ```bash
   npm run lint
   npm run type-check
   ```
4. **Push and create PR** with clear description
5. **Wait for review** and CI checks to pass
6. **Address feedback** and update PR
7. **Squash and merge** after approval

### 7. Code Review Guidelines

**Reviewers should check:**

- ✅ Code follows style guide
- ✅ Tests are comprehensive
- ✅ No security vulnerabilities
- ✅ Documentation is updated
- ✅ Performance considerations addressed

**Authors should:**

- ✅ Self-review before requesting review
- ✅ Respond to feedback promptly
- ✅ Keep PRs focused and small
- ✅ Update PR description if scope changes

## Coding Standards

### TypeScript

```typescript
// ✅ Good: Type safety, clear naming
interface CreatePollRequest {
  question: string;
  choices: string[];
  deadline: string;
}

export async function createPoll(data: CreatePollRequest): Promise<Poll> {
  // Implementation
}

// ❌ Bad: Any types, unclear naming
async function cp(data: any): Promise<any> {
  // Implementation
}
```

### React Components

```typescript
// ✅ Good: Server Component by default
export default async function PollPage({ params }: Props) {
  const poll = await fetchPoll(params.id);
  return <PollDisplay poll={poll} />;
}

// Client Component only when needed
('use client');
export function VotingForm() {
  const [selected, setSelected] = useState<string>();
  // Interactive logic
}
```

### Error Handling

```typescript
// ✅ Good: Proper error handling
try {
  const result = await riskyOperation();
  return formatSuccessResponse(result);
} catch (error) {
  logError({ error, context: { action: 'riskyOperation' } });
  return formatErrorResponse('Operation failed', 500);
}
```

### Database Queries

```typescript
// ✅ Good: RLS enforced, proper error handling
const { data, error } = await supabase.from('polls').select('*').eq('id', pollId).single();

if (error) throw error;
```

## Project-Specific Guidelines

### API Routes

- Use `formatSuccessResponse()` and `formatErrorResponse()`
- Add rate limiting with `rateLimit()`
- Validate input with Zod schemas
- Include proper error messages

### Components

- Keep components small (<300 lines)
- Extract reusable logic to hooks
- Use Tailwind for styling (no inline styles)
- Sanitize user input with `sanitizeInput()`

### Database

- Always use RLS policies
- Add indexes for query performance
- Document complex queries
- Test migrations locally first

## Getting Help

- **Issues**: Check existing issues or create new one
- **Discussions**: Ask questions in GitHub Discussions
- **Documentation**: See `specs/` folder for detailed docs

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
