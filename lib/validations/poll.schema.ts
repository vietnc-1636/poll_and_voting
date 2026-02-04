import { z } from 'zod';

// Poll creation schema
export const createPollSchema = z.object({
  question: z
    .string()
    .min(10, 'Question must be at least 10 characters')
    .max(500, 'Question must not exceed 500 characters'),
  choices: z
    .array(
      z.object({
        text: z
          .string()
          .min(1, 'Choice text is required')
          .max(200, 'Choice text must not exceed 200 characters'),
        position: z.number().int().min(1).max(10),
      })
    )
    .min(2, 'Poll must have at least 2 choices')
    .max(10, 'Poll cannot have more than 10 choices'),
  deadline: z.string().refine(
    (date) => {
      const deadlineDate = new Date(date);
      const now = new Date();
      const oneMinuteFromNow = new Date(now.getTime() + 60 * 1000);
      const maxDate = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000); // 90 days

      return deadlineDate >= oneMinuteFromNow && deadlineDate <= maxDate;
    },
    {
      message: 'Deadline must be between 1 minute and 90 days from now',
    }
  ),
  visibility_mode: z.enum(['hidden', 'live', 'creator-only'], {
    message: 'Invalid visibility mode',
  }),
});

// Poll update schema
export const updatePollSchema = z.object({
  status: z.enum(['active', 'closed', 'deleted']).optional(),
  deadline: z.string().optional(),
  visibility_mode: z.enum(['hidden', 'live', 'creator-only']).optional(),
});

export type CreatePollInput = z.infer<typeof createPollSchema>;
export type UpdatePollInput = z.infer<typeof updatePollSchema>;
