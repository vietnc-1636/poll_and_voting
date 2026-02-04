/**
 * T180: Global error boundary for unhandled errors
 * 
 * Purpose: Catch and display errors gracefully across the entire app
 * - Prevents white screen of death
 * - Provides user-friendly error messages
 * - Offers recovery actions (reset, go home)
 * 
 * Usage: Automatically applied to all routes by Next.js
 */

'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log error to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Global error boundary caught:', error);
    }

    // TODO: Log to Sentry or other error tracking service (T182)
    // logErrorToSentry(error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
      <Card className="max-w-lg w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="h-5 w-5" />
            Something went wrong!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* User-friendly error message */}
          <p className="text-gray-600">
            We apologize for the inconvenience. An unexpected error occurred while processing your request.
          </p>

          {/* Technical details (only in development) */}
          {process.env.NODE_ENV === 'development' && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm font-semibold text-red-800 mb-1">Error Details (dev only):</p>
              <p className="text-xs text-red-700 font-mono break-all">
                {error.message || 'Unknown error'}
              </p>
              {error.digest && (
                <p className="text-xs text-red-600 mt-1">
                  Error ID: {error.digest}
                </p>
              )}
            </div>
          )}

          {/* Recovery actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              onClick={reset}
              variant="primary"
              className="flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </Button>
            <Button
              onClick={() => window.location.href = '/'}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Home className="h-4 w-4" />
              Go Home
            </Button>
          </div>

          {/* Help text */}
          <p className="text-sm text-gray-500 pt-2">
            If this problem persists, please contact support or try refreshing the page.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
