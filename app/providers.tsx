/**
 * T175: React Query provider with 60-second stale time for client-side caching
 * 
 * Purpose: Configure QueryClient for optimal cache management
 * - 60-second stale time (per spec SC-004)
 * - Reduces API calls for frequently accessed data
 * - Automatic refetch on window focus
 * 
 * Usage: Wrap app root in layout.tsx
 */

'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState } from 'react';

export function Providers({ children }: { children: React.ReactNode }) {
  // Create QueryClient instance with optimized defaults
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // T175: 60-second stale time per SC-004 (data considered fresh for 60s)
            staleTime: 60 * 1000, // 60 seconds
            
            // Cache data for 5 minutes (300s)
            gcTime: 5 * 60 * 1000,
            
            // Refetch on window focus for real-time updates
            refetchOnWindowFocus: true,
            
            // Don't refetch on mount if data is fresh
            refetchOnMount: false,
            
            // Retry failed requests 3 times
            retry: 3,
            
            // Exponential backoff for retries
            retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
          },
          mutations: {
            // Retry failed mutations once
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {/* Show React Query devtools in development */}
      {process.env.NODE_ENV === 'development' && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  );
}
