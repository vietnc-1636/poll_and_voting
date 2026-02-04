'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { ChevronLeft, ChevronRight, Copy, ExternalLink } from 'lucide-react';

interface Poll {
  id: string;
  question: string;
  status: 'active' | 'closed' | 'expired';
  total_votes: number;
  deadline: string;
  visibility_mode: 'hidden' | 'live' | 'creator-only';
  created_at: string;
}

interface PollListProps {
  initialPolls: Poll[];
  initialTotal: number;
  initialPage: number;
  pageSize: number;
}

export default function PollList({
  initialPolls,
  initialTotal,
  initialPage,
  pageSize,
}: PollListProps) {
  const [polls, setPolls] = useState<Poll[]>(initialPolls);
  const [total, setTotal] = useState(initialTotal);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = useState(false);

  const totalPages = Math.ceil(total / pageSize);
  const hasNext = currentPage < totalPages;
  const hasPrev = currentPage > 1;

  const fetchPolls = async (page: number, status: string, sort: string, order: 'asc' | 'desc') => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pageSize.toString(),
        sortBy: sort,
        order,
      });

      if (status !== 'all') {
        params.append('status', status);
      }

      const response = await fetch(`/api/polls?${params}`);
      const data = await response.json();

      if (response.ok) {
        setPolls(data.data.polls);
        setTotal(data.data.pagination.total);
        setCurrentPage(page);
      }
    } catch (error) {
      console.error('Error fetching polls:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (status: string) => {
    setStatusFilter(status);
    fetchPolls(1, status, sortBy, sortOrder);
  };

  const handleSortChange = (sort: string) => {
    setSortBy(sort);
    fetchPolls(currentPage, statusFilter, sort, sortOrder);
  };

  const handleOrderToggle = () => {
    const newOrder = sortOrder === 'asc' ? 'desc' : 'asc';
    setSortOrder(newOrder);
    fetchPolls(currentPage, statusFilter, sortBy, newOrder);
  };

  const handlePageChange = (page: number) => {
    fetchPolls(page, statusFilter, sortBy, sortOrder);
  };

  const copyLink = (pollId: string) => {
    const link = `${window.location.origin}/p/${pollId}`;
    navigator.clipboard.writeText(link);
    alert('Link copied to clipboard!');
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      active: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800',
      expired: 'bg-red-100 text-red-800',
    };
    return (
      <span
        className={`px-2 py-1 text-xs font-medium rounded-full ${
          styles[status as keyof typeof styles] || styles.closed
        }`}
      >
        {status.toUpperCase()}
      </span>
    );
  };

  const getVisibilityBadge = (mode: string) => {
    const icons = {
      hidden: '🔒',
      live: '📡',
      'creator-only': '👤',
    };
    return (
      <span className="text-xs text-gray-600">
        {icons[mode as keyof typeof icons]} {mode.replace('-', ' ')}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Filters and Sort */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="closed">Closed</option>
                <option value="expired">Expired</option>
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="created_at">Created Date</option>
                <option value="deadline">Deadline</option>
                <option value="total_votes">Total Votes</option>
              </select>
            </div>

            {/* Sort Order */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Order
              </label>
              <Button
                onClick={handleOrderToggle}
                variant="outline"
                className="w-full"
              >
                {sortOrder === 'asc' ? '↑ Ascending' : '↓ Descending'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Poll List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="text-gray-500 mt-2">Loading polls...</p>
        </div>
      ) : polls.length > 0 ? (
        <div className="space-y-4">
          {polls.map((poll) => (
            <Card key={poll.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{poll.question}</CardTitle>
                  {getStatusBadge(poll.status)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="space-y-2 text-sm">
                    <p className="text-gray-600">
                      <span className="font-medium">Total Votes:</span> {poll.total_votes}
                    </p>
                    <p className="text-gray-600">
                      <span className="font-medium">Deadline:</span>{' '}
                      {new Date(poll.deadline).toLocaleString()}
                    </p>
                    <p className="text-gray-600">
                      <span className="font-medium">Visibility:</span>{' '}
                      {getVisibilityBadge(poll.visibility_mode)}
                    </p>
                  </div>
                  <div className="space-y-2 text-sm">
                    <p className="text-gray-600">
                      <span className="font-medium">Created:</span>{' '}
                      {new Date(poll.created_at).toLocaleString()}
                    </p>
                    <p className="text-gray-600">
                      <span className="font-medium">Poll ID:</span>{' '}
                      <code className="text-xs bg-gray-100 px-1 py-0.5 rounded">
                        {poll.id.slice(0, 8)}...
                      </code>
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Link href={`/p/${poll.id}`} target="_blank">
                    <Button variant="outline" size="sm">
                      <ExternalLink className="h-4 w-4 mr-1" />
                      View Poll
                    </Button>
                  </Link>
                  <Link href={`/polls/${poll.id}`}>
                    <Button variant="outline" size="sm">
                      Details
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyLink(poll.id)}
                  >
                    <Copy className="h-4 w-4 mr-1" />
                    Copy Link
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-gray-500 mb-4">
              {statusFilter === 'all'
                ? "You haven't created any polls yet."
                : `No ${statusFilter} polls found.`}
            </p>
            <Link href="/polls/new">
              <Button>Create Your First Poll</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Showing page {currentPage} of {totalPages} ({total} total polls)
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={!hasPrev || loading}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={!hasNext || loading}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
