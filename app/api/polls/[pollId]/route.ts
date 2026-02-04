import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/supabase/auth';
import { formatErrorResponse, formatSuccessResponse } from '@/lib/utils/errors';

/**
 * PATCH /api/polls/[pollId] - Update poll (close or extend deadline)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ pollId: string }> }
) {
  try {
    const { pollId } = await params;
    const supabase = await createClient();
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return NextResponse.json(
        formatErrorResponse('Unauthorized', 401),
        { status: 401 }
      );
    }

    // Fetch poll
    const { data: poll, error: pollError } = await supabase
      .from('polls')
      .select('*')
      .eq('id', pollId)
      .single();

    if (pollError || !poll) {
      return NextResponse.json(
        formatErrorResponse('Poll not found', 404),
        { status: 404 }
      );
    }

    // Check if user is creator
    if (poll.creator_id !== currentUser.id) {
      return NextResponse.json(
        formatErrorResponse('Only poll creator can update this poll', 403),
        { status: 403 }
      );
    }

    const body = await request.json();
    const { action, deadline } = body;

    // Handle close poll action
    if (action === 'close') {
      if (poll.status === 'closed') {
        return NextResponse.json(
          formatErrorResponse('Poll is already closed', 400),
          { status: 400 }
        );
      }

      const { data: updatedPoll, error: updateError } = await supabase
        .from('polls')
        .update({
          status: 'closed',
          closed_at: new Date().toISOString(),
          closed_reason: 'manual_close',
        })
        .eq('id', pollId)
        .select()
        .single();

      if (updateError) {
        console.error('Error closing poll:', updateError);
        return NextResponse.json(
          formatErrorResponse('Failed to close poll', 500),
          { status: 500 }
        );
      }

      return NextResponse.json(
        formatSuccessResponse(updatedPoll, 'Poll closed successfully'),
        { status: 200 }
      );
    }

    // Handle extend deadline action
    if (action === 'extend_deadline') {
      if (!deadline) {
        return NextResponse.json(
          formatErrorResponse('New deadline is required', 400),
          { status: 400 }
        );
      }

      // Check if votes have been cast
      if (poll.first_vote_at) {
        return NextResponse.json(
          formatErrorResponse(
            'Cannot extend deadline after votes have been cast',
            403
          ),
          { status: 403 }
        );
      }

      // Validate new deadline
      const newDeadline = new Date(deadline);
      const now = new Date();
      const maxDeadline = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000); // 90 days

      if (newDeadline <= now) {
        return NextResponse.json(
          formatErrorResponse('New deadline must be in the future', 400),
          { status: 400 }
        );
      }

      if (newDeadline > maxDeadline) {
        return NextResponse.json(
          formatErrorResponse('Deadline cannot be more than 90 days from now', 400),
          { status: 400 }
        );
      }

      const { data: updatedPoll, error: updateError } = await supabase
        .from('polls')
        .update({
          deadline: newDeadline.toISOString(),
        })
        .eq('id', pollId)
        .select()
        .single();

      if (updateError) {
        console.error('Error extending deadline:', updateError);
        return NextResponse.json(
          formatErrorResponse('Failed to extend deadline', 500),
          { status: 500 }
        );
      }

      return NextResponse.json(
        formatSuccessResponse(updatedPoll, 'Deadline extended successfully'),
        { status: 200 }
      );
    }

    return NextResponse.json(
      formatErrorResponse('Invalid action', 400),
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Error in PATCH /api/polls/[id]:', error);
    return NextResponse.json(
      formatErrorResponse('Internal server error', 500),
      { status: 500 }
    );
  }
}
