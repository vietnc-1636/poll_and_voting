'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Calendar } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface ExtendDeadlineButtonProps {
  pollId: string;
  currentDeadline: string;
  hasVotes: boolean;
}

export default function ExtendDeadlineButton({
  pollId,
  currentDeadline,
  hasVotes,
}: ExtendDeadlineButtonProps) {
  const router = useRouter();
  const [showDialog, setShowDialog] = useState(false);
  const [newDeadline, setNewDeadline] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (hasVotes) {
    return (
      <div className="text-sm text-gray-500">
        <p>⚠️ Deadline cannot be extended after votes are cast</p>
      </div>
    );
  }

  const handleExtend = async () => {
    if (!newDeadline) {
      setError('Please select a new deadline');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/polls/${pollId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'extend_deadline',
          deadline: newDeadline,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error?.message || 'Failed to extend deadline');
      }

      // Success - refresh page to show updated deadline
      router.refresh();
      setShowDialog(false);
      setNewDeadline('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Calculate min and max dates for input
  const now = new Date();
  now.setMinutes(now.getMinutes() + 1); // At least 1 minute from now
  const minDate = now.toISOString().slice(0, 16);

  const maxDate = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
  const maxDateStr = maxDate.toISOString().slice(0, 16);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowDialog(true)}
      >
        <Calendar className="h-4 w-4 mr-1" />
        Extend Deadline
      </Button>

      {/* Extension Dialog */}
      {showDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">Extend Deadline</h3>
            <p className="text-sm text-gray-600 mb-4">
              Set a new deadline for this poll. The deadline must be between 1 minute
              and 90 days from now.
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Current Deadline
              </label>
              <p className="text-sm text-gray-900">
                {new Date(currentDeadline).toLocaleString()}
              </p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                New Deadline *
              </label>
              <Input
                type="datetime-local"
                value={newDeadline}
                onChange={(e) => setNewDeadline(e.target.value)}
                min={minDate}
                max={maxDateStr}
              />
            </div>

            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-800 px-3 py-2 rounded text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowDialog(false);
                  setNewDeadline('');
                  setError('');
                }}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleExtend}
                loading={loading}
                disabled={loading || !newDeadline}
              >
                Extend Deadline
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
