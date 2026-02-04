#!/bin/bash
# T190: Verify all secrets are in .env.local and not committed to Git
# Usage: ./scripts/verify-secrets.sh

set -e

echo "🔒 Verifying secrets security..."

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if .env.local exists
if [ ! -f .env.local ]; then
  echo -e "${RED}✗ .env.local not found!${NC}"
  echo "  Create .env.local from .env.local.example"
  exit 1
fi

echo -e "${GREEN}✓ .env.local exists${NC}"

# Check if .env.local is in .gitignore
if ! grep -q ".env.local" .gitignore 2>/dev/null; then
  echo -e "${RED}✗ .env.local not in .gitignore!${NC}"
  echo "  Add .env.local to .gitignore immediately"
  exit 1
fi

echo -e "${GREEN}✓ .env.local is in .gitignore${NC}"

# Check if .env.local is tracked by Git
if git ls-files --error-unmatch .env.local 2>/dev/null; then
  echo -e "${RED}✗ .env.local is tracked by Git!${NC}"
  echo "  Run: git rm --cached .env.local"
  exit 1
fi

echo -e "${GREEN}✓ .env.local not tracked by Git${NC}"

# Check for hardcoded secrets in source code
echo ""
echo "Checking for hardcoded secrets in source code..."

# Patterns to search for
SECRET_PATTERNS=(
  "NEXT_PUBLIC_SUPABASE_URL=http"
  "NEXT_PUBLIC_SUPABASE_ANON_KEY=[a-zA-Z0-9]"
  "SUPABASE_SERVICE_ROLE_KEY=[a-zA-Z0-9]"
  "UPSTASH_REDIS_REST_URL=http"
  "UPSTASH_REDIS_REST_TOKEN=[a-zA-Z0-9]"
  "password.*=.*['\"]"
  "apiKey.*=.*['\"]"
  "secret.*=.*['\"]"
)

FOUND_SECRETS=0

for pattern in "${SECRET_PATTERNS[@]}"; do
  # Search in source files (exclude node_modules, .next, .env files)
  if git grep -i -E "$pattern" -- "*.ts" "*.tsx" "*.js" "*.jsx" 2>/dev/null | grep -v ".env" | grep -v "node_modules" | grep -v ".next"; then
    echo -e "${RED}✗ Found potential hardcoded secret: $pattern${NC}"
    FOUND_SECRETS=1
  fi
done

if [ $FOUND_SECRETS -eq 0 ]; then
  echo -e "${GREEN}✓ No hardcoded secrets found in source code${NC}"
else
  echo -e "${RED}✗ Hardcoded secrets detected! Move them to .env.local${NC}"
  exit 1
fi

# Check required environment variables
echo ""
echo "Checking required environment variables..."

REQUIRED_VARS=(
  "NEXT_PUBLIC_SUPABASE_URL"
  "NEXT_PUBLIC_SUPABASE_ANON_KEY"
)

MISSING_VARS=0

for var in "${REQUIRED_VARS[@]}"; do
  if ! grep -q "^$var=" .env.local; then
    echo -e "${RED}✗ Missing required variable: $var${NC}"
    MISSING_VARS=1
  else
    echo -e "${GREEN}✓ $var is set${NC}"
  fi
done

if [ $MISSING_VARS -eq 1 ]; then
  echo -e "${YELLOW}⚠️  Some required variables are missing${NC}"
  echo "  Copy missing variables from .env.local.example"
fi

# Check for placeholder values
echo ""
echo "Checking for placeholder values..."

PLACEHOLDER_PATTERNS=(
  "your-project-url"
  "your-anon-key"
  "your-service-role-key"
  "your-redis-url"
  "your-token"
)

FOUND_PLACEHOLDERS=0

for pattern in "${PLACEHOLDER_PATTERNS[@]}"; do
  if grep -q "$pattern" .env.local 2>/dev/null; then
    echo -e "${YELLOW}⚠️  Found placeholder value: $pattern${NC}"
    FOUND_PLACEHOLDERS=1
  fi
done

if [ $FOUND_PLACEHOLDERS -eq 0 ]; then
  echo -e "${GREEN}✓ No placeholder values found${NC}"
else
  echo -e "${YELLOW}⚠️  Update placeholder values with real credentials${NC}"
fi

# Check file permissions (Unix-like systems)
if [ -f .env.local ]; then
  PERMS=$(stat -c "%a" .env.local 2>/dev/null || stat -f "%A" .env.local 2>/dev/null)
  if [ "$PERMS" != "600" ] && [ "$PERMS" != "0600" ]; then
    echo -e "${YELLOW}⚠️  .env.local permissions are $PERMS (recommended: 600)${NC}"
    echo "  Run: chmod 600 .env.local"
  else
    echo -e "${GREEN}✓ .env.local has secure permissions ($PERMS)${NC}"
  fi
fi

# Summary
echo ""
echo "========================================="
if [ $FOUND_SECRETS -eq 0 ] && [ $MISSING_VARS -eq 0 ]; then
  echo -e "${GREEN}✓ All security checks passed!${NC}"
  exit 0
else
  echo -e "${RED}✗ Security issues detected${NC}"
  echo "  Fix the issues above before committing"
  exit 1
fi
