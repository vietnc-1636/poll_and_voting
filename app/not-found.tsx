/**
 * T181: Custom 404 Not Found page
 * 
 * Purpose: Provide helpful navigation when user lands on non-existent page
 * - User-friendly message
 * - Quick links to common pages
 * - Search functionality (future enhancement)
 * 
 * Usage: Automatically rendered by Next.js for 404 errors
 */

import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Home, Search, FileQuestion, ArrowLeft } from 'lucide-react';

// Disable static rendering
export const dynamic = 'force-dynamic';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
      <Card className="max-w-lg w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-700">
            <FileQuestion className="h-6 w-6" />
            Page Not Found
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 404 visual indicator */}
          <div className="text-center py-6">
            <p className="text-8xl font-bold text-gray-300">404</p>
          </div>

          {/* User-friendly message */}
          <div className="text-center space-y-2">
            <p className="text-lg text-gray-700">
              Oops! We couldn't find that page.
            </p>
            <p className="text-sm text-gray-500">
              The page you're looking for might have been removed, had its name changed, or is temporarily unavailable.
            </p>
          </div>

          {/* Quick navigation links */}
          <div className="space-y-3">
            <p className="text-sm font-semibold text-gray-600">Quick Links:</p>
            
            <Link href="/" className="block">
              <Button variant="primary" className="w-full flex items-center justify-center gap-2">
                <Home className="h-4 w-4" />
                Go to Homepage
              </Button>
            </Link>

            <Link href="/polls" className="block">
              <Button variant="outline" className="w-full flex items-center justify-center gap-2">
                <Search className="h-4 w-4" />
                View My Polls
              </Button>
            </Link>

            <Link href="/create-poll" className="block">
              <Button variant="outline" className="w-full flex items-center justify-center gap-2">
                <FileQuestion className="h-4 w-4" />
                Create New Poll
              </Button>
            </Link>

            <Button
              variant="ghost"
              onClick={() => window.history.back()}
              className="w-full flex items-center justify-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Go Back
            </Button>
          </div>

          {/* Help text */}
          <p className="text-xs text-gray-400 text-center pt-4">
            Error Code: 404 - Page Not Found
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
