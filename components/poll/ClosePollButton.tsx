'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { XCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface ClosePollButtonProps {
  pollId: string;
  pollStatus: string;
}

export default function ClosePollButton({ pollId, pollStatus }: ClosePollButtonProps) {
  const router = useRouter();
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (pollStatus !== 'active') {
    return null;
  }

  const handleClose = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/polls/${pollId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'close' }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error?.message || 'Failed to close poll');
      }

      // Success - refresh page to show updated status
      router.refresh();
      setShowConfirm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        variant="danger"
        size="sm"
        onClick={() => setShowConfirm(true)}
      >
        <XCircle className="h-4 w-4 mr-1" />
        Close Poll Early
      </Button>

      {/* Confirmation Dialog */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">Close Poll Early?</h3>
            <p className="text-sm text-gray-600 mb-4">
              This will immediately stop voting on this poll. Results will be finalized
              with the current vote count. This action cannot be undone.
            </p>

            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-800 px-3 py-2 rounded text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowConfirm(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleClose}
                loading={loading}
                disabled={loading}
              >
                Yes, Close Poll
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
