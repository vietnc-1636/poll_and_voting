import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/supabase/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { formatToLocalTime } from '@/lib/utils/timezone';
import Link from 'next/link';
import { ArrowLeft, Copy, ExternalLink } from 'lucide-react';
import QRCodeDisplay from '@/components/poll/QRCodeDisplay';
import ClosePollButton from '@/components/poll/ClosePollButton';
import ExtendDeadlineButton from '@/components/poll/ExtendDeadlineButton';

// T174: ISR with 10-second revalidation for poll details
export const revalidate = 10;

interface PollDetailsPageProps {
  params: {
    pollId: string;
  };
}

export default async function PollDetailsPage({ params }: PollDetailsPageProps) {
  const { pollId } = params;
  const supabase = await createClient();
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect('/login');
  }

  // Fetch poll with choices and results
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

  // Check if user is the creator
  if (poll.creator_id !== currentUser.id) {
    redirect('/polls');
  }

  // Fetch results
  const { data: results } = await supabase
    .from('poll_results_aggregated')
    .select('*')
    .eq('poll_id', pollId)
    .order('choice_text', { ascending: true });

  // Fetch recent votes
  const { data: recentVotes } = await supabase
    .from('votes')
    .select('id, created_at, choice_id')
    .eq('poll_id', pollId)
    .order('created_at', { ascending: false })
    .limit(10);

  const pollUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/p/${pollId}`;
  const isActive = poll.status === 'active' && new Date(poll.deadline) > new Date();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/polls">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back to Polls
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Poll Info */}
            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-2xl">{poll.question}</CardTitle>
                  <span
                    className={`px-3 py-1 text-sm font-medium rounded-full ${
                      poll.status === 'active'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {poll.status.toUpperCase()}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600 font-medium">Deadline</p>
                    <p className="text-gray-900">{formatToLocalTime(poll.deadline)}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-medium">Total Votes</p>
                    <p className="text-gray-900">{poll.total_votes}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-medium">Visibility Mode</p>
                    <p className="text-gray-900 capitalize">
                      {poll.visibility_mode.replace('-', ' ')}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-medium">Created</p>
                    <p className="text-gray-900">{formatToLocalTime(poll.created_at)}</p>
                  </div>
                  {poll.closed_at && (
                    <div>
                      <p className="text-gray-600 font-medium">Closed At</p>
                      <p className="text-gray-900">{formatToLocalTime(poll.closed_at)}</p>
                    </div>
                  )}
                  {poll.closed_reason && (
                    <div>
                      <p className="text-gray-600 font-medium">Closed Reason</p>
                      <p className="text-gray-900 capitalize">
                        {poll.closed_reason.replace('_', ' ')}
                      </p>
                    </div>
                  )}
                </div>

                {isActive && (
                  <div className="pt-4 border-t space-y-2">
                    <div className="flex gap-2">
                      <ClosePollButton pollId={poll.id} pollStatus={poll.status} />
                      <ExtendDeadlineButton
                        pollId={poll.id}
                        currentDeadline={poll.deadline}
                        hasVotes={!!poll.first_vote_at}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Results */}
            <Card>
              <CardHeader>
                <CardTitle>Results Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                {results && results.length > 0 ? (
                  <div className="space-y-4">
                    {results.map((result) => (
                      <div key={result.choice_id} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium">{result.choice_text}</span>
                          <span className="text-gray-600">
                            {result.vote_count} votes ({result.percentage}%)
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div
                            className="bg-blue-600 h-3 rounded-full transition-all"
                            style={{ width: `${result.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">No votes yet</p>
                )}
              </CardContent>
            </Card>

            {/* Recent Votes */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Votes</CardTitle>
              </CardHeader>
              <CardContent>
                {recentVotes && recentVotes.length > 0 ? (
                  <div className="space-y-2">
                    {recentVotes.map((vote) => {
                      const choice = poll.choices.find((c: any) => c.id === vote.choice_id);
                      return (
                        <div
                          key={vote.id}
                          className="flex justify-between items-center text-sm py-2 border-b last:border-0"
                        >
                          <span className="text-gray-900">{choice?.text}</span>
                          <span className="text-gray-500">
                            {new Date(vote.created_at).toLocaleString()}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">No votes yet</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Shareable Link */}
            <Card>
              <CardHeader>
                <CardTitle>Share Poll</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Poll URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={pollUrl}
                      readOnly
                      className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(pollUrl);
                      }}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <QRCodeDisplay url={pollUrl} />

                <Link href={pollUrl} target="_blank">
                  <Button variant="outline" className="w-full">
                    <ExternalLink className="h-4 w-4 mr-1" />
                    Open Poll
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Choices */}
            <Card>
              <CardHeader>
                <CardTitle>Poll Choices</CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-2">
                  {poll.choices
                    .sort((a: any, b: any) => a.position - b.position)
                    .map((choice: any, index: number) => (
                      <li key={choice.id} className="text-sm">
                        <span className="font-medium">{index + 1}.</span> {choice.text}
                      </li>
                    ))}
                </ol>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
