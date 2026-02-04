'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { generateFingerprint, generateSessionToken } from '@/lib/utils/fingerprint';
import { useRouter } from 'next/navigation';

interface VotingInterfaceProps {
  pollId: string;
  choices: Array<{
    id: string;
    text: string;
    position: number;
  }>;
  deadline: string;
}

export default function VotingInterface({ pollId, choices, deadline }: VotingInterfaceProps) {
  const router = useRouter();
  const [selectedChoice, setSelectedChoice] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [voted, setVoted] = useState(false);
  const [voterIdentifier, setVoterIdentifier] = useState<string>('');

  useEffect(() => {
    // Generate voter identifier on mount
    const initVoter = async () => {
      try {
        const fingerprint = await generateFingerprint();
        let sessionToken = localStorage.getItem('poll_session_token');
        
        if (!sessionToken) {
          sessionToken = generateSessionToken();
          localStorage.setItem('poll_session_token', sessionToken);
        }

        const identifier = `${fingerprint}_${sessionToken}`;
        setVoterIdentifier(identifier);

        // Check if already voted
        const hasVoted = localStorage.getItem(`poll_${pollId}_voted`);
        if (hasVoted) {
          setVoted(true);
        }
      } catch (err) {
        console.error('Error initializing voter:', err);
      }
    };

    initVoter();
  }, [pollId]);

  const handleVote = async () => {
    if (!selectedChoice || !voterIdentifier) {
      setError('Please select a choice');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await fetch(`/api/polls/${pollId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          choice_id: selectedChoice,
          voter_identifier: voterIdentifier,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error?.message || 'Failed to submit vote');
      }

      // Mark as voted in localStorage
      localStorage.setItem(`poll_${pollId}_voted`, 'true');
      localStorage.setItem(`poll_${pollId}_choice`, selectedChoice);
      
      setVoted(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const isExpired = new Date(deadline) < new Date();

  if (voted) {
    return (
      <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg text-center">
        <p className="font-medium">✓ Your vote has been recorded</p>
        <p className="text-sm mt-1">Thank you for participating!</p>
      </div>
    );
  }

  if (isExpired) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-center">
        <p className="font-medium">Voting has closed</p>
        <p className="text-sm mt-1">This poll is no longer accepting votes.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <p className="text-sm text-gray-700 font-medium">Select your choice:</p>
      
      <div className="space-y-3">
        {choices
          .sort((a, b) => a.position - b.position)
          .map((choice) => (
            <label
              key={choice.id}
              className={`flex items-center gap-3 p-4 border rounded-lg cursor-pointer transition ${
                selectedChoice === choice.id
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-300 hover:bg-gray-50'
              }`}
            >
              <input
                type="radio"
                name="choice"
                value={choice.id}
                checked={selectedChoice === choice.id}
                onChange={(e) => setSelectedChoice(e.target.value)}
                className="h-4 w-4 text-blue-600"
              />
              <span className="text-gray-900">{choice.text}</span>
            </label>
          ))}
      </div>

      <Button
        onClick={handleVote}
        loading={loading}
        disabled={!selectedChoice || loading}
        className="w-full"
      >
        Submit Vote
      </Button>
    </div>
  );
}
