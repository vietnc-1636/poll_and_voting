/**
 * API Response types
 */

export interface SuccessResponse<T = unknown> {
  data: T;
  message?: string;
}

export interface ErrorResponse {
  error: {
    error: string;
    message: string;
    code?: string;
    details?: Record<string, unknown>;
  };
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

/**
 * Poll types
 */

export interface Poll {
  id: string;
  creator_id: string;
  question: string;
  deadline: string;
  visibility_mode: 'hidden' | 'live' | 'creator-only';
  status: 'active' | 'closed' | 'deleted';
  first_vote_at: string | null;
  created_at: string;
  updated_at: string;
  total_votes: number;
  shareable_link: string;
  closed_at: string | null;
  closed_reason: 'deadline_expired' | 'manual_close' | null;
}

export interface Choice {
  id: string;
  poll_id: string;
  text: string;
  position: number;
  created_at: string;
}

export interface Vote {
  id: string;
  poll_id: string;
  choice_id: string;
  voter_identifier: string;
  created_at: string;
  ip_address: string | null;
  user_agent: string | null;
}

export interface PollWithChoices extends Poll {
  choices: Choice[];
}

export interface PollResult {
  choice_id: string;
  choice_text: string;
  vote_count: number;
  percentage: number;
}

/**
 * Auth types
 */

export interface UserProfile {
  id: string;
  display_name: string | null;
  created_at: string;
  updated_at: string;
}
