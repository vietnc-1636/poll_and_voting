/**
 * T182: Error logging utility with Sentry integration placeholder
 * 
 * Purpose: Centralized error logging for debugging and monitoring
 * - Console logging in development
 * - Sentry integration for production (TODO)
 * - Contextual error information
 * 
 * Usage: Import and call logError() in catch blocks and error boundaries
 */

interface ErrorContext {
  userId?: string;
  pollId?: string;
  action?: string;
  url?: string;
  additionalInfo?: Record<string, any>;
}

interface LogErrorOptions {
  error: Error | unknown;
  context?: ErrorContext;
  level?: 'error' | 'warning' | 'info';
}

/**
 * Log error to console (dev) and Sentry (prod)
 */
export function logError({ error, context, level = 'error' }: LogErrorOptions): void {
  const errorInfo = {
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
    timestamp: new Date().toISOString(),
    context: {
      ...context,
      url: typeof window !== 'undefined' ? window.location.href : context?.url,
      userAgent: typeof window !== 'undefined' ? navigator.userAgent : undefined,
    },
    level,
  };

  // Development: Log to console
  if (process.env.NODE_ENV === 'development') {
    console.group(`🔴 ${level.toUpperCase()}: ${errorInfo.message}`);
    console.error('Error:', error);
    if (errorInfo.stack) {
      console.error('Stack:', errorInfo.stack);
    }
    console.log('Context:', errorInfo.context);
    console.log('Timestamp:', errorInfo.timestamp);
    console.groupEnd();
  }

  // Production: Log to Sentry (TODO)
  if (process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_SENTRY_DSN) {
    // TODO: Integrate Sentry SDK
    /*
    Sentry.captureException(error, {
      level: level as Sentry.SeverityLevel,
      tags: {
        action: context?.action,
        pollId: context?.pollId,
      },
      user: context?.userId ? { id: context.userId } : undefined,
      extra: errorInfo.context,
    });
    */
    
    // Placeholder: Send to custom logging endpoint
    try {
      fetch('/api/logs/error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(errorInfo),
      }).catch(() => {
        // Silently fail if logging endpoint is unavailable
      });
    } catch {
      // Silently fail to avoid cascading errors
    }
  }
}

/**
 * Log warning (non-critical issue)
 */
export function logWarning(message: string, context?: ErrorContext): void {
  logError({
    error: new Error(message),
    context,
    level: 'warning',
  });
}

/**
 * Log info (tracking events)
 */
export function logInfo(message: string, context?: ErrorContext): void {
  logError({
    error: new Error(message),
    context,
    level: 'info',
  });
}

/**
 * Wrap async function with automatic error logging
 */
export function withErrorLogging<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  context?: ErrorContext
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args);
    } catch (error) {
      logError({ error, context });
      throw error; // Re-throw after logging
    }
  }) as T;
}

/**
 * Handle API errors with user-friendly messages
 */
export function handleApiError(error: unknown): string {
  if (error instanceof Error) {
    // Network errors
    if (error.message.includes('fetch')) {
      return 'Network error. Please check your connection and try again.';
    }
    
    // Timeout errors
    if (error.message.includes('timeout')) {
      return 'Request timed out. Please try again.';
    }
    
    // Default error message
    return error.message;
  }
  
  return 'An unexpected error occurred. Please try again.';
}

/**
 * Format error for display to user
 */
export function formatUserFriendlyError(error: unknown): string {
  if (typeof error === 'string') {
    return error;
  }
  
  if (error instanceof Error) {
    // Map technical errors to user-friendly messages
    const errorMap: Record<string, string> = {
      'Unauthorized': 'You must be logged in to perform this action.',
      'Forbidden': 'You do not have permission to perform this action.',
      'Not Found': 'The requested resource was not found.',
      'Conflict': 'This action conflicts with existing data.',
      'Validation Error': 'Please check your input and try again.',
    };
    
    return errorMap[error.message] || error.message;
  }
  
  return 'An unexpected error occurred.';
}
