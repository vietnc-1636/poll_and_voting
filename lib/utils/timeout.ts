/**
 * T184: Request timeout handling utility
 * 
 * Purpose: Prevent long-running requests from hanging
 * - 5-second timeout for API requests (per spec SC-006)
 * - Graceful timeout error handling
 * - Compatible with Next.js App Router
 * 
 * Usage: Wrap API route handlers with withTimeout()
 */

/**
 * Timeout error class
 */
export class TimeoutError extends Error {
  constructor(message: string = 'Request timed out') {
    super(message);
    this.name = 'TimeoutError';
  }
}

/**
 * Create a promise that rejects after specified milliseconds
 */
function createTimeoutPromise(ms: number): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => {
      reject(new TimeoutError(`Request exceeded ${ms}ms timeout`));
    }, ms);
  });
}

/**
 * Wrap a promise with a timeout
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number = 5000
): Promise<T> {
  return Promise.race([promise, createTimeoutPromise(timeoutMs)]);
}

/**
 * Wrap API route handler with timeout (Next.js App Router)
 */
export function withTimeoutHandler<T extends (...args: any[]) => Promise<Response>>(
  handler: T,
  timeoutMs: number = 5000
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await withTimeout(handler(...args), timeoutMs);
    } catch (error) {
      if (error instanceof TimeoutError) {
        return Response.json(
          {
            success: false,
            error: 'Request timed out. Please try again.',
            code: 'TIMEOUT',
          },
          { status: 504 } // Gateway Timeout
        );
      }
      throw error; // Re-throw other errors
    }
  }) as T;
}

/**
 * Wrap Supabase query with timeout
 */
export async function withQueryTimeout<T>(
  queryPromise: Promise<T>,
  queryName: string = 'Database query',
  timeoutMs: number = 5000
): Promise<T> {
  try {
    return await withTimeout(queryPromise, timeoutMs);
  } catch (error) {
    if (error instanceof TimeoutError) {
      throw new Error(`${queryName} timed out after ${timeoutMs}ms`);
    }
    throw error;
  }
}

/**
 * Fetch with timeout (for external API calls)
 */
export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = 5000
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new TimeoutError(`Fetch to ${url} timed out after ${timeoutMs}ms`);
    }
    throw error;
  }
}

/**
 * Execute multiple promises with timeout
 */
export async function promiseAllWithTimeout<T>(
  promises: Promise<T>[],
  timeoutMs: number = 5000
): Promise<T[]> {
  return withTimeout(Promise.all(promises), timeoutMs);
}

/**
 * Check if error is a timeout error
 */
export function isTimeoutError(error: unknown): boolean {
  return error instanceof TimeoutError ||
         (error instanceof Error && error.name === 'TimeoutError') ||
         (error instanceof Error && error.name === 'AbortError');
}
