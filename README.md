# Poll & Voting System

A modern, deadline-based polling application built with Next.js 16, Supabase, and TypeScript. Create polls, collect votes anonymously, and track results with real-time visibility controls.

## ✨ Features

- **🔐 Authentication**: Secure email/password login with Supabase Auth
- **📊 Poll Creation**: Create polls with 2-10 choices and configurable deadlines
- **🗳️ Anonymous Voting**: One vote per device using fingerprint-based tracking
- **👁️ Visibility Modes**:
  - Hidden (results after deadline)
  - Live (real-time results)
  - Creator-only (private until deadline)
- **📈 Dashboard**: Manage polls with filters, sorting, and pagination
- **⏰ Deadline Management**: Extend or close polls early
- **📱 QR Codes**: Share polls via scannable QR codes
- **🔒 Security**: CSRF protection, RLS policies, rate limiting, input sanitization

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Supabase account ([supabase.com](https://supabase.com))

### Installation

```bash
# Clone repository
git clone <repo-url>
cd poll_and_voting

# Install dependencies
npm install

# Set up environment variables
cp .env.local.example .env.local
# Edit .env.local with your Supabase credentials

# Run database migrations
# (Copy SQL from supabase/migrations/ to Supabase SQL Editor)

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 📖 Documentation

- [Setup Guide](specs/001-deadline-voting/quickstart.md)
- [API Documentation](specs/001-deadline-voting/contracts/api.md)
- [Data Model](specs/001-deadline-voting/data-model.md)
- [Technical Plan](specs/001-deadline-voting/plan.md)

## 🏗️ Tech Stack

- **Framework**: Next.js 16 (App Router, Server Components)
- **Language**: TypeScript 5.3+
- **Database**: PostgreSQL (Supabase)
- **Authentication**: Supabase Auth
- **Styling**: Tailwind CSS 3
- **State Management**: React Query 5
- **Forms**: React Hook Form 7 + Zod validation
- **Testing**: Jest (unit/integration), Playwright (E2E)

## 📁 Project Structure

```
├── app/                  # Next.js App Router
│   ├── (auth)/          # Authentication pages
│   ├── (dashboard)/     # Protected dashboard
│   ├── p/[pollId]/      # Public poll pages
│   └── api/             # API routes
├── components/          # React components
│   ├── ui/              # Base UI components
│   ├── poll/            # Poll-specific components
│   └── dashboard/       # Dashboard components
├── lib/                 # Utilities and helpers
│   ├── supabase/        # Supabase client & auth
│   └── utils/           # Utility functions
├── supabase/
│   └── migrations/      # Database migrations
└── __tests__/           # Test files
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run E2E tests
npx playwright test

# Type checking
npm run type-check

# Linting
npm run lint
```

## 🔒 Security

- CSRF protection via origin validation
- Row Level Security (RLS) on all database tables
- Input sanitization with DOMPurify
- Rate limiting (10 votes/min per IP)
- Content Security Policy headers
- Secrets verification script: `./scripts/verify-secrets.sh`

## 📦 Deployment

See [Deployment Guide](specs/001-deadline-voting/tasks.md#phase-8-deployment-preparation) for production setup with Vercel and Supabase.

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development workflow and coding standards.

## 📄 License

MIT License - see LICENSE file for details

---

Built with ❤️ using Next.js and Supabase
