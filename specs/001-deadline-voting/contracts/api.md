# API Contracts: Deadline-Based Poll & Voting System

**Purpose**: Define RESTful API endpoints for Next.js API routes.

**Base URL**: `http://localhost:3000/api` (development) | `https://your-domain.com/api` (production)  
**Authentication**: JWT tokens from Supabase Auth (Bearer token in Authorization header)  
**Content-Type**: `application/json`

## Authentication

### POST /api/auth/register

Register a new poll creator account.

**Request**:

```json
{
  "email": "creator@example.com",
  "password": "SecurePassword123!",
  "displayName": "John Doe"
}
```

**Response** (201 Created):

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "email": "creator@example.com",
      "displayName": "John Doe",
      "createdAt": "2025-12-18T10:30:00.000Z"
    },
    "session": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "v1.MRjpvdThvbiob3VfZGlkfhJhdF90b2tlbiI6ImJlZjI3ZDU...",
      "expiresAt": "2025-12-19T10:30:00.000Z"
    }
  }
}
```

**Errors**:

```json
// 400 Bad Request - Invalid input
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid email format",
    "details": {
      "email": ["Must be a valid email address"]
    }
  }
}

// 409 Conflict - Email already exists
{
  "success": false,
  "error": {
    "code": "EMAIL_EXISTS",
    "message": "An account with this email already exists"
  }
}
```

---

### POST /api/auth/login

Authenticate and obtain session tokens.

**Request**:

```json
{
  "email": "creator@example.com",
  "password": "SecurePassword123!"
}
```

**Response** (200 OK):

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "email": "creator@example.com",
      "displayName": "John Doe"
    },
    "session": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "v1.MRjpvdThvbiob3VfZGlkfhJhdF90b2tlbiI6ImJlZjI3ZDU...",
      "expiresAt": "2025-12-19T10:30:00.000Z"
    }
  }
}
```

**Errors**:

```json
// 401 Unauthorized - Invalid credentials
{
  "success": false,
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password"
  }
}
```

---

### POST /api/auth/logout

Invalidate current session.

**Headers**:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response** (200 OK):

```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

## Polls

### POST /api/polls

Create a new poll (requires authentication).

**Headers**:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
```

**Request**:

```json
{
  "question": "What's our next team lunch?",
  "choices": ["Pizza", "Sushi", "Tacos"],
  "deadline": "2025-12-18T14:30:00.000Z",
  "visibilityMode": "live"
}
```

**Response** (201 Created):

```json
{
  "success": true,
  "data": {
    "poll": {
      "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "question": "What's our next team lunch?",
      "choices": [
        {
          "id": "a3bb189e-8bf9-3888-9912-ace4e6543002",
          "text": "Pizza",
          "position": 1
        },
        {
          "id": "b4cc289f-9cga-4999-0023-bdf5f7654113",
          "text": "Sushi",
          "position": 2
        },
        {
          "id": "c5dd390g-0dhb-5000-1134-ceg6g8765224",
          "text": "Tacos",
          "position": 3
        }
      ],
      "deadline": "2025-12-18T14:30:00.000Z",
      "visibilityMode": "live",
      "status": "active",
      "createdAt": "2025-12-18T10:30:00.000Z",
      "shareableLink": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "publicUrl": "https://your-domain.com/p/f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "totalVotes": 0,
      "creator": {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "displayName": "John Doe"
      }
    }
  }
}
```

**Errors**:

```json
// 400 Bad Request - Validation error
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid poll data",
    "details": {
      "question": ["Question must be between 10 and 500 characters"],
      "choices": ["Must have between 2 and 10 choices"],
      "deadline": ["Deadline must be in the future"]
    }
  }
}

// 401 Unauthorized - Not authenticated
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required to create polls"
  }
}

// 429 Too Many Requests - Rate limit exceeded
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "You have created too many polls. Please try again later.",
    "retryAfter": 3600
  }
}
```

---

### GET /api/polls/:id

Get poll details by ID.

**Parameters**:

- `id` (path): Poll ID or shareable link UUID

**Response** (200 OK):

```json
{
  "success": true,
  "data": {
    "poll": {
      "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "question": "What's our next team lunch?",
      "choices": [
        {
          "id": "a3bb189e-8bf9-3888-9912-ace4e6543002",
          "text": "Pizza",
          "position": 1
        },
        {
          "id": "b4cc289f-9cga-4999-0023-bdf5f7654113",
          "text": "Sushi",
          "position": 2
        },
        {
          "id": "c5dd390g-0dhb-5000-1134-ceg6g8765224",
          "text": "Tacos",
          "position": 3
        }
      ],
      "deadline": "2025-12-18T14:30:00.000Z",
      "visibilityMode": "live",
      "status": "active",
      "createdAt": "2025-12-18T10:30:00.000Z",
      "totalVotes": 15,
      "timeRemaining": 14400,
      "hasVoted": false,
      "userVote": null,
      "results": null,
      "creator": {
        "displayName": "John Doe"
      }
    }
  }
}
```

**Response with Results** (when visible based on visibility mode):

```json
{
  "success": true,
  "data": {
    "poll": {
      "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "question": "What's our next team lunch?",
      "choices": [...],
      "deadline": "2025-12-18T14:30:00.000Z",
      "visibilityMode": "live",
      "status": "active",
      "totalVotes": 15,
      "hasVoted": true,
      "userVote": "a3bb189e-8bf9-3888-9912-ace4e6543002",
      "results": [
        {
          "choiceId": "a3bb189e-8bf9-3888-9912-ace4e6543002",
          "choiceText": "Pizza",
          "voteCount": 8,
          "percentage": 53.3
        },
        {
          "choiceId": "b4cc289f-9cga-4999-0023-bdf5f7654113",
          "choiceText": "Sushi",
          "voteCount": 5,
          "percentage": 33.3
        },
        {
          "choiceId": "c5dd390g-0dhb-5000-1134-ceg6g8765224",
          "choiceText": "Tacos",
          "voteCount": 2,
          "percentage": 13.3
        }
      ]
    }
  }
}
```

**Errors**:

```json
// 404 Not Found
{
  "success": false,
  "error": {
    "code": "POLL_NOT_FOUND",
    "message": "Poll not found or has been deleted"
  }
}
```

---

### GET /api/polls

Get polls created by authenticated user (requires authentication).

**Headers**:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Query Parameters**:

- `status` (optional): Filter by status ('active', 'closed', 'all'). Default: 'all'
- `page` (optional): Page number. Default: 1
- `limit` (optional): Items per page (max 50). Default: 20
- `sort` (optional): Sort by ('created_at', 'deadline', 'total_votes'). Default: 'created_at'
- `order` (optional): Sort order ('asc', 'desc'). Default: 'desc'

**Response** (200 OK):

```json
{
  "success": true,
  "data": {
    "polls": [
      {
        "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
        "question": "What's our next team lunch?",
        "deadline": "2025-12-18T14:30:00.000Z",
        "status": "active",
        "visibilityMode": "live",
        "totalVotes": 15,
        "createdAt": "2025-12-18T10:30:00.000Z",
        "publicUrl": "https://your-domain.com/p/f47ac10b-58cc-4372-a567-0e02b2c3d479",
        "timeRemaining": 14400
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 42,
      "totalPages": 3,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

**Errors**:

```json
// 401 Unauthorized
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  }
}
```

---

### PATCH /api/polls/:id

Update poll settings (requires authentication, must be poll creator).

**Headers**:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
```

**Request** (only allowed fields):

```json
{
  "status": "closed"
}
```

**Note**: `deadline` and `visibilityMode` cannot be changed after first vote (enforced by database RLS policy).

**Response** (200 OK):

```json
{
  "success": true,
  "data": {
    "poll": {
      "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "status": "closed",
      "closedAt": "2025-12-18T11:00:00.000Z",
      "closedReason": "manual_close"
    }
  }
}
```

**Errors**:

```json
// 403 Forbidden - Not poll creator
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have permission to modify this poll"
  }
}

// 409 Conflict - Cannot modify after first vote
{
  "success": false,
  "error": {
    "code": "POLL_LOCKED",
    "message": "Cannot modify deadline or visibility mode after votes have been cast"
  }
}
```

---

### DELETE /api/polls/:id

Delete a poll (soft delete - sets status to 'deleted').

**Headers**:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response** (200 OK):

```json
{
  "success": true,
  "message": "Poll deleted successfully"
}
```

**Errors**:

```json
// 403 Forbidden - Not poll creator
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have permission to delete this poll"
  }
}
```

---

## Voting

### POST /api/polls/:id/vote

Submit a vote on a poll (anonymous - no authentication required).

**Parameters**:

- `id` (path): Poll ID or shareable link UUID

**Headers**:

```
Content-Type: application/json
X-Voter-Fingerprint: sha256_hash_of_fingerprint
```

**Request**:

```json
{
  "choiceId": "a3bb189e-8bf9-3888-9912-ace4e6543002"
}
```

**Response** (201 Created):

```json
{
  "success": true,
  "data": {
    "vote": {
      "id": "d6ee491h-1eic-6111-2245-dfh7h9876335",
      "pollId": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "choiceId": "a3bb189e-8bf9-3888-9912-ace4e6543002",
      "choiceText": "Pizza",
      "submittedAt": "2025-12-18T11:15:00.000Z"
    },
    "results": [
      {
        "choiceId": "a3bb189e-8bf9-3888-9912-ace4e6543002",
        "choiceText": "Pizza",
        "voteCount": 9,
        "percentage": 56.3
      },
      {
        "choiceId": "b4cc289f-9cga-4999-0023-bdf5f7654113",
        "choiceText": "Sushi",
        "voteCount": 5,
        "percentage": 31.3
      },
      {
        "choiceId": "c5dd390g-0dhb-5000-1134-ceg6g8765224",
        "choiceText": "Tacos",
        "voteCount": 2,
        "percentage": 12.5
      }
    ]
  }
}
```

**Note**: `results` field only included if poll visibility mode is 'live'. For 'hidden' mode, results not included until deadline passes.

**Errors**:

```json
// 400 Bad Request - Invalid choice
{
  "success": false,
  "error": {
    "code": "INVALID_CHOICE",
    "message": "Selected choice does not exist for this poll"
  }
}

// 403 Forbidden - Poll expired
{
  "success": false,
  "error": {
    "code": "POLL_EXPIRED",
    "message": "Voting deadline has passed",
    "deadline": "2025-12-18T14:30:00.000Z"
  }
}

// 409 Conflict - Already voted
{
  "success": false,
  "error": {
    "code": "ALREADY_VOTED",
    "message": "You have already voted on this poll",
    "yourVote": {
      "choiceId": "a3bb189e-8bf9-3888-9912-ace4e6543002",
      "choiceText": "Pizza",
      "submittedAt": "2025-12-18T11:00:00.000Z"
    }
  }
}

// 429 Too Many Requests - Rate limit
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many vote attempts. Please try again later.",
    "retryAfter": 60
  }
}
```

---

### GET /api/polls/:id/results

Get poll results (respects visibility settings).

**Parameters**:

- `id` (path): Poll ID or shareable link UUID

**Query Parameters**:

- `includeVoterIdentity` (optional): Include voter list (only for creator). Default: false

**Response** (200 OK):

```json
{
  "success": true,
  "data": {
    "poll": {
      "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "question": "What's our next team lunch?",
      "status": "active",
      "deadline": "2025-12-18T14:30:00.000Z",
      "totalVotes": 16
    },
    "results": [
      {
        "choiceId": "a3bb189e-8bf9-3888-9912-ace4e6543002",
        "choiceText": "Pizza",
        "voteCount": 9,
        "percentage": 56.3,
        "position": 1
      },
      {
        "choiceId": "b4cc289f-9cga-4999-0023-bdf5f7654113",
        "choiceText": "Sushi",
        "voteCount": 5,
        "percentage": 31.3,
        "position": 2
      },
      {
        "choiceId": "c5dd390g-0dhb-5000-1134-ceg6g8765224",
        "choiceText": "Tacos",
        "voteCount": 2,
        "percentage": 12.5,
        "position": 3
      }
    ],
    "metadata": {
      "firstVoteAt": "2025-12-18T10:35:00.000Z",
      "lastVoteAt": "2025-12-18T11:15:00.000Z",
      "averageVotesPerHour": 8.5
    }
  }
}
```

**Errors**:

```json
// 403 Forbidden - Results not yet visible
{
  "success": false,
  "error": {
    "code": "RESULTS_HIDDEN",
    "message": "Results will be visible after the voting deadline",
    "deadline": "2025-12-18T14:30:00.000Z"
  }
}
```

---

### GET /api/polls/:id/check-eligibility

Check if current user/session can vote on poll.

**Parameters**:

- `id` (path): Poll ID or shareable link UUID

**Headers**:

```
X-Voter-Fingerprint: sha256_hash_of_fingerprint
```

**Response** (200 OK):

```json
{
  "success": true,
  "data": {
    "canVote": true,
    "reason": "Eligible to vote",
    "pollStatus": "active",
    "deadline": "2025-12-18T14:30:00.000Z",
    "timeRemaining": 12600
  }
}
```

**Response** (already voted):

```json
{
  "success": true,
  "data": {
    "canVote": false,
    "reason": "You have already voted on this poll",
    "hasVoted": true,
    "userVote": {
      "choiceId": "a3bb189e-8bf9-3888-9912-ace4e6543002",
      "choiceText": "Pizza",
      "submittedAt": "2025-12-18T11:00:00.000Z"
    }
  }
}
```

---

## Real-Time Subscriptions

### WebSocket: Real-Time Results Updates

Connect to Supabase real-time channel for live poll result updates.

**Connection** (client-side):

```typescript
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Subscribe to poll vote insertions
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
    (payload) => {
      console.log("New vote:", payload);
      // Refresh results from API or update locally
    }
  )
  .subscribe();

// Cleanup
channel.unsubscribe();
```

**Events**:

- `INSERT` on `votes` table: New vote submitted
- Client should refetch results or update local state optimistically

---

## Error Response Format

All error responses follow this structure:

```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string; // Machine-readable error code
    message: string; // Human-readable error message
    details?: Record<string, string[]>; // Field-level validation errors
    retryAfter?: number; // Seconds to wait before retry (rate limiting)
  };
}
```

**Standard Error Codes**:

- `VALIDATION_ERROR`: Invalid request payload
- `UNAUTHORIZED`: Authentication required
- `FORBIDDEN`: Insufficient permissions
- `NOT_FOUND`: Resource not found
- `POLL_NOT_FOUND`: Specific poll not found
- `POLL_EXPIRED`: Voting deadline has passed
- `POLL_LOCKED`: Cannot modify after first vote
- `ALREADY_VOTED`: User has already voted
- `INVALID_CHOICE`: Choice does not exist
- `RATE_LIMIT_EXCEEDED`: Too many requests
- `EMAIL_EXISTS`: Email already registered
- `INVALID_CREDENTIALS`: Wrong email/password
- `INTERNAL_ERROR`: Server error (500)

---

## Rate Limiting Headers

All responses include rate limiting headers:

```
X-RateLimit-Limit: 10         # Max requests per window
X-RateLimit-Remaining: 7      # Remaining requests
X-RateLimit-Reset: 1702900800 # Unix timestamp when limit resets
```

**Rate Limits**:

- Vote submission: 10 requests per minute per IP
- Poll creation: 5 requests per hour per user
- Poll updates: 20 requests per hour per user
- Read endpoints: 100 requests per minute per IP

---

## Pagination

List endpoints (`GET /api/polls`) use cursor-based pagination:

**Request**:

```
GET /api/polls?page=2&limit=20
```

**Response**:

```json
{
  "data": [...],
  "pagination": {
    "page": 2,
    "limit": 20,
    "total": 42,
    "totalPages": 3,
    "hasNext": true,
    "hasPrev": true
  }
}
```

---

## CORS Configuration

API supports CORS for browser-based clients:

```
Access-Control-Allow-Origin: *  (or specific domain in production)
Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization, X-Voter-Fingerprint
Access-Control-Max-Age: 86400
```

---

## Summary

**Total Endpoints**: 11 REST endpoints + 1 WebSocket subscription

**Authentication Required**:

- POST /api/polls (create poll)
- GET /api/polls (list my polls)
- PATCH /api/polls/:id (update poll)
- DELETE /api/polls/:id (delete poll)

**Public (No Auth)**:

- GET /api/polls/:id (view poll)
- POST /api/polls/:id/vote (submit vote)
- GET /api/polls/:id/results (view results - visibility enforced)
- GET /api/polls/:id/check-eligibility (check vote eligibility)

**Key Features**:

- ✅ RESTful design with consistent response format
- ✅ Comprehensive error handling with field-level details
- ✅ Rate limiting headers and enforcement
- ✅ Real-time updates via Supabase subscriptions
- ✅ Anonymous voting with fingerprint-based tracking
- ✅ Pagination for list endpoints
- ✅ CORS support for browser clients

All API contracts align with functional requirements from specification and constitutional principles.
