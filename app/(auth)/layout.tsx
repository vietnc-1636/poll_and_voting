import { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/Card';

// Disable static rendering for auth pages
export const dynamic = 'force-dynamic';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Poll & Voting</h1>
          <p className="mt-2 text-gray-600">Deadline-based polls made simple</p>
        </div>
        <Card>
          <CardContent className="pt-6">{children}</CardContent>
        </Card>
      </div>
    </div>
  );
}
