import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import PollList from '@/components/dashboard/PollList';
import Link from 'next/link';
import { Plus, BarChart3, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';

// T174: ISR with 10-second revalidation for dashboard
export const revalidate = 10;

interface SearchParams {
  page?: string;
  status?: string;
  sortBy?: string;
  order?: string;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Parse query params
  const page = parseInt(searchParams.page || '1', 10);
  const limit = 20;
  const status = searchParams.status;
  const sortBy = searchParams.sortBy || 'created_at';
  const order = searchParams.order || 'desc';

  // Fetch user's polls with pagination
  const offset = (page - 1) * limit;

  let query = supabase
    .from('polls')
    .select('*', { count: 'exact' })
    .eq('creator_id', user.id);

  // Apply filters
  if (status && ['active', 'closed', 'expired'].includes(status)) {
    query = query.eq('status', status);
  }

  // Apply sorting
  const validSortFields = ['created_at', 'deadline', 'total_votes'];
  const sortField = validSortFields.includes(sortBy) ? sortBy : 'created_at';
  const sortOrder = order === 'asc';

  query = query
    .order(sortField, { ascending: sortOrder })
    .range(offset, offset + limit - 1);

  const { data: polls, count } = await query;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-6 w-6 text-blue-600" />
              <span className="text-xl font-bold">Poll & Voting</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">{user.email}</span>
              <form action="/api/auth/logout" method="POST">
                <Button type="submit" variant="outline" size="sm">
                  <LogOut className="h-4 w-4 mr-1" />
                  Logout
                </Button>
              </form>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Polls</h1>
            <p className="text-gray-600 mt-1">
              {count ? `${count} total poll${count !== 1 ? 's' : ''}` : 'No polls yet'}
            </p>
          </div>
          <Link href="/polls/new">
            <Button>
              <Plus className="h-4 w-4 mr-1" />
              Create Poll
            </Button>
          </Link>
        </div>

        <PollList
          initialPolls={polls || []}
          initialTotal={count || 0}
          initialPage={page}
          pageSize={limit}
        />
      </div>
    </div>
  );
}
