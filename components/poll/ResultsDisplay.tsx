'use client';

import { useEffect, useState } from 'react';
import { Loading } from '@/components/ui/Loading';
import { Clock } from 'lucide-react';
import { getTimeRemaining } from '@/lib/utils/timezone';

interface ResultsDisplayProps {
  pollId: string;
  visibilityMode: 'hidden' | 'live' | 'creator-only';
  deadline: string;
  totalVotes: number;
  isCreator?: boolean;
}

interface PollResult {
  choice_id: string;
  choice_text: string;
  vote_count: number;
  percentage: number;
}

export default function ResultsDisplay({
  pollId,
  visibilityMode,
  deadline,
  totalVotes,
  isCreator = false,
}: ResultsDisplayProps) {
  const [results, setResults] = useState<PollResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [canViewResults, setCanViewResults] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<string>('');

  useEffect(() => {
    const checkVisibility = () => {
      const now = new Date();
      const deadlineDate = new Date(deadline);

      // Creator can always see results for creator-only mode
      if (visibilityMode === 'creator-only' && isCreator) {
        return true;
      }

      if (visibilityMode === 'live') {
        return true;
      }

      if (visibilityMode === 'hidden' && now > deadlineDate) {
        return true;
      }

      return false;
    };

    setCanViewResults(checkVisibility());
  }, [visibilityMode, deadline, isCreator]);

  // Update countdown for hidden mode
  useEffect(() => {
    if (visibilityMode === 'hidden' && new Date(deadline) > new Date()) {
      const updateCountdown = () => {
        const remaining = getTimeRemaining(deadline);
        if (remaining.total > 0) {
          const parts = [];
          if (remaining.days > 0) parts.push(`${remaining.days}d`);
          if (remaining.hours > 0) parts.push(`${remaining.hours}h`);
          if (remaining.minutes > 0) parts.push(`${remaining.minutes}m`);
          if (remaining.seconds > 0) parts.push(`${remaining.seconds}s`);
          setTimeRemaining(parts.join(' '));
        } else {
          setTimeRemaining('');
          setCanViewResults(true);
        }
      };

      updateCountdown();
      const interval = setInterval(updateCountdown, 1000);
      return () => clearInterval(interval);
    }
  }, [visibilityMode, deadline]);

  useEffect(() => {
    const fetchResults = async () => {
      if (!canViewResults) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/polls/${pollId}/results`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error?.message || 'Failed to fetch results');
        }

        setResults(data.data || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchResults();

    // Refresh results every 10 seconds if visibility is live
    if (visibilityMode === 'live' && canViewResults) {
      const interval = setInterval(fetchResults, 10000);
      return () => clearInterval(interval);
    }
  }, [pollId, canViewResults, visibilityMode]);

  if (visibilityMode === 'hidden' && new Date(deadline) > new Date()) {
    return (
      <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-lg">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Clock className="h-5 w-5" />
          <p className="font-medium">Results hidden until deadline</p>
        </div>
        <p className="text-sm text-center">Results will be revealed in: <span className="font-semibold">{timeRemaining}</span></p>
        <p className="text-xs text-center mt-1 text-blue-700">You&apos;ll be able to see the results after voting closes.</p>
      </div>
    );
  }

  if (visibilityMode === 'creator-only' && !isCreator) {
    return (
      <div className="bg-gray-50 border border-gray-200 text-gray-800 px-4 py-3 rounded-lg text-center">
        <p className="font-medium">🔒 Results visible to creator only</p>
        <p className="text-sm mt-1">Poll results are private to the poll creator.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="py-8">
        <Loading />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
        {error}
      </div>
    );
  }

  if (results.length === 0 || totalVotes === 0) {
    return (
      <div className="bg-gray-50 border border-gray-200 text-gray-600 px-4 py-3 rounded-lg text-center">
        <p className="font-medium">No votes yet</p>
        <p className="text-sm mt-1">Be the first to vote!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Results</h3>
      <div className="space-y-3">
        {results.map((result) => (
          <div key={result.choice_id} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="font-medium text-gray-900">{result.choice_text}</span>
              <span className="text-gray-600">
                {result.vote_count} votes ({result.percentage}%)
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${result.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      <p className="text-sm text-gray-500 text-center mt-4">Total votes: {totalVotes}</p>
    </div>
  );
}
