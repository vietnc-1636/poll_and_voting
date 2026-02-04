import { z } from 'zod';

// Vote submission schema
export const voteSchema = z.object({
  choice_id: z.string().uuid('Invalid choice ID'),
  voter_identifier: z.string().min(1, 'Voter identifier is required'),
});

export type VoteInput = z.infer<typeof voteSchema>;
