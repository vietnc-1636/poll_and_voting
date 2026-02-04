// Generated TypeScript types for Supabase database
// This file will be auto-generated using: npx supabase gen types typescript

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string;
          display_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      polls: {
        Row: {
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
        };
        Insert: {
          id?: string;
          creator_id: string;
          question: string;
          deadline: string;
          visibility_mode: 'hidden' | 'live' | 'creator-only';
          status?: 'active' | 'closed' | 'deleted';
          first_vote_at?: string | null;
          created_at?: string;
          updated_at?: string;
          total_votes?: number;
          shareable_link?: string;
          closed_at?: string | null;
          closed_reason?: 'deadline_expired' | 'manual_close' | null;
        };
        Update: {
          id?: string;
          creator_id?: string;
          question?: string;
          deadline?: string;
          visibility_mode?: 'hidden' | 'live' | 'creator-only';
          status?: 'active' | 'closed' | 'deleted';
          first_vote_at?: string | null;
          created_at?: string;
          updated_at?: string;
          total_votes?: number;
          shareable_link?: string;
          closed_at?: string | null;
          closed_reason?: 'deadline_expired' | 'manual_close' | null;
        };
      };
      choices: {
        Row: {
          id: string;
          poll_id: string;
          text: string;
          position: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          poll_id: string;
          text: string;
          position: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          poll_id?: string;
          text?: string;
          position?: number;
          created_at?: string;
        };
      };
      votes: {
        Row: {
          id: string;
          poll_id: string;
          choice_id: string;
          voter_identifier: string;
          created_at: string;
          ip_address: string | null;
          user_agent: string | null;
        };
        Insert: {
          id?: string;
          poll_id: string;
          choice_id: string;
          voter_identifier: string;
          created_at?: string;
          ip_address?: string | null;
          user_agent?: string | null;
        };
        Update: {
          id?: string;
          poll_id?: string;
          choice_id?: string;
          voter_identifier?: string;
          created_at?: string;
          ip_address?: string | null;
          user_agent?: string | null;
        };
      };
      vote_sessions: {
        Row: {
          id: string;
          session_token: string;
          fingerprint_hash: string;
          ip_address: string;
          user_agent: string | null;
          created_at: string;
          expires_at: string;
        };
        Insert: {
          id?: string;
          session_token: string;
          fingerprint_hash: string;
          ip_address: string;
          user_agent?: string | null;
          created_at?: string;
          expires_at?: string;
        };
        Update: {
          id?: string;
          session_token?: string;
          fingerprint_hash?: string;
          ip_address?: string;
          user_agent?: string | null;
          created_at?: string;
          expires_at?: string;
        };
      };
    };
    Views: {
      poll_results_aggregated: {
        Row: {
          poll_id: string;
          choice_id: string;
          choice_text: string;
          choice_position: number;
          vote_count: number;
          percentage: number;
        };
      };
    };
    Functions: {
      get_poll_results: {
        Args: { poll_id: string };
        Returns: Array<{
          choice_id: string;
          choice_text: string;
          vote_count: number;
          percentage: number;
        }>;
      };
      check_voter_eligibility: {
        Args: { poll_id: string; voter_identifier: string };
        Returns: Array<{
          can_vote: boolean;
          reason: string;
        }>;
      };
      close_expired_polls: {
        Args: Record<string, never>;
        Returns: number;
      };
      refresh_poll_results: {
        Args: Record<string, never>;
        Returns: void;
      };
    };
  };
}
