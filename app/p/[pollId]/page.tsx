import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/supabase/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import CountdownTimer from '@/components/poll/CountdownTimer';
import VotingInterface from '@/components/poll/VotingInterface';
import ResultsDisplay from '@/components/poll/ResultsDisplay';
import { formatToLocalTime } from '@/lib/utils/timezone';

// T174: ISR with 10-second revalidation for poll pages
export const revalidate = 10;

interface PollPageProps {
  params: {
    pollId: string;
  };
}

export default async function PollPage({ params }: PollPageProps) {
  const { pollId } = params;
  const supabase = await createClient();
  
  // Get current user (may be null for anonymous users)
  const currentUser = await getCurrentUser();

  // Fetch poll with choices
  const { data: poll, error } = await supabase
    .from('polls')
    .select(
      `
      *,
      choices (*)
    `
    )
    .eq('id', pollId)
    .single();

  if (error || !poll) {
    notFound();
  }
  
  const isCreator = currentUser?.id === poll.creator_id;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{poll.question}</CardTitle>
            <div className="flex flex-col gap-2 mt-4 text-sm text-gray-600">
              <p>Deadline: {formatToLocalTime(poll.deadline)}</p>
              <CountdownTimer deadline={poll.deadline} />
              {isCreator && (
                <div className="mt-2 bg-purple-50 border border-purple-200 text-purple-800 px-3 py-2 rounded-lg">
                  <p className="text-xs font-medium">🎨 You are the creator of this poll</p>
                  <p className="text-xs mt-0.5">
                    Visibility: <span className="font-semibold capitalize">{poll.visibility_mode.replace('-', ' ')}</span>
                  </p>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <VotingInterface
              pollId={poll.id}
              choices={poll.choices}
              deadline={poll.deadline}
            />

            <div className="text-center text-sm text-gray-600">
              <p>
                Results visibility:{' '}
                <span className="font-medium capitalize">
                  {poll.visibility_mode.replace('-', ' ')}
                </span>
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <ResultsDisplay
              pollId={poll.id}
              visibilityMode={poll.visibility_mode}
              deadline={poll.deadline}
              totalVotes={poll.total_votes}
              isCreator={isCreator}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
