/**
 * Standardized API error structure
 */
export interface ApiError {
  error: string;
  message: string;
  code?: string;
  details?: Record<string, unknown>;
}

/**
 * Format error response
 * @param error Error object or string
 * @param statusCode HTTP status code
 * @returns Standardized error response
 */
export const formatErrorResponse = (
  error: unknown,
  statusCode: number = 500
): { error: ApiError; status: number } => {
  if (error instanceof Error) {
    return {
      error: {
        error: error.name || 'Error',
        message: error.message,
        code: getErrorCode(statusCode),
      },
      status: statusCode,
    };
  }

  if (typeof error === 'string') {
    return {
      error: {
        error: 'Error',
        message: error,
        code: getErrorCode(statusCode),
      },
      status: statusCode,
    };
  }

  return {
    error: {
      error: 'Unknown Error',
      message: 'An unexpected error occurred',
      code: 'UNKNOWN_ERROR',
    },
    status: 500,
  };
};

/**
 * Get error code from status code
 * @param statusCode HTTP status code
 * @returns Error code string
 */
const getErrorCode = (statusCode: number): string => {
  const codes: Record<number, string> = {
    400: 'VALIDATION_ERROR',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    409: 'CONFLICT',
    422: 'UNPROCESSABLE_ENTITY',
    429: 'RATE_LIMIT_EXCEEDED',
    500: 'INTERNAL_ERROR',
  };

  return codes[statusCode] || 'UNKNOWN_ERROR';
};

/**
 * Format success response
 * @param data Response data
 * @param message Optional success message
 * @returns Standardized success response
 */
export const formatSuccessResponse = <T>(
  data: T,
  message?: string
): { data: T; message?: string } => {
  return message ? { data, message } : { data };
};
