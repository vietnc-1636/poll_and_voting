/**
 * T183: Improved validation error messages
 * 
 * Purpose: User-friendly, actionable validation messages
 * - Clear explanation of what went wrong
 * - How to fix the issue
 * - Examples of valid input
 * 
 * Usage: Import and use in form validation schemas
 */

export const validationMessages = {
  // Common field validations
  required: (fieldName: string) => `${fieldName} is required.`,
  minLength: (fieldName: string, min: number) => 
    `${fieldName} must be at least ${min} characters long.`,
  maxLength: (fieldName: string, max: number) => 
    `${fieldName} must not exceed ${max} characters.`,
  min: (fieldName: string, min: number) => 
    `${fieldName} must be at least ${min}.`,
  max: (fieldName: string, max: number) => 
    `${fieldName} must not exceed ${max}.`,
  
  // Email validation
  email: {
    invalid: 'Please enter a valid email address (e.g., user@example.com).',
    required: 'Email address is required.',
  },
  
  // Password validation
  password: {
    required: 'Password is required.',
    minLength: 'Password must be at least 8 characters long.',
    weak: 'Password must include uppercase, lowercase, number, and special character.',
    mismatch: 'Passwords do not match. Please try again.',
  },
  
  // Poll question validation
  pollQuestion: {
    required: 'Poll question is required.',
    minLength: 'Question must be at least 10 characters long to be clear.',
    maxLength: 'Question must not exceed 200 characters for readability.',
    example: 'Example: "What is your favorite programming language?"',
  },
  
  // Poll choices validation
  pollChoices: {
    required: 'At least 2 choices are required.',
    minChoices: 'Please provide at least 2 choices for voters to select from.',
    maxChoices: 'Maximum 10 choices allowed to keep the poll manageable.',
    duplicates: 'Duplicate choices detected. Each choice must be unique.',
    empty: 'Empty choices are not allowed. Please fill all choice fields.',
    minLength: 'Each choice must be at least 1 character long.',
    maxLength: 'Each choice must not exceed 100 characters.',
  },
  
  // Deadline validation
  deadline: {
    required: 'Poll deadline is required.',
    past: 'Deadline must be in the future. Please select a later date.',
    tooSoon: 'Deadline must be at least 5 minutes from now to allow voting.',
    tooFar: 'Deadline must be within 90 days from now.',
    format: 'Invalid date format. Please use YYYY-MM-DD HH:MM format.',
    example: 'Example: 2024-12-31 23:59',
  },
  
  // Visibility mode validation
  visibilityMode: {
    required: 'Visibility mode is required.',
    invalid: 'Invalid visibility mode. Choose: hidden, live, or creator-only.',
    explanation: {
      hidden: 'Results hidden until deadline expires.',
      live: 'Results visible in real-time as votes come in.',
      creatorOnly: 'Only you can see results before deadline.',
    },
  },
  
  // Voting validation
  voting: {
    alreadyVoted: 'You have already voted in this poll. Each person can only vote once.',
    pollClosed: 'This poll is closed and no longer accepting votes.',
    pollExpired: 'This poll has expired. Voting closed at the deadline.',
    noChoice: 'Please select a choice before submitting your vote.',
  },
  
  // API error messages
  api: {
    networkError: 'Network error. Please check your connection and try again.',
    timeout: 'Request timed out. Please try again.',
    serverError: 'Server error. Please try again later.',
    unauthorized: 'You must be logged in to perform this action.',
    forbidden: 'You do not have permission to perform this action.',
    notFound: 'The requested resource was not found.',
    conflict: 'This action conflicts with existing data.',
    rateLimitExceeded: 'Too many requests. Please wait a moment and try again.',
  },
  
  // Authentication validation
  auth: {
    loginFailed: 'Invalid email or password. Please try again.',
    signupFailed: 'Account creation failed. Please try again.',
    emailTaken: 'This email is already registered. Please login instead.',
    sessionExpired: 'Your session has expired. Please login again.',
  },
  
  // General validation
  general: {
    invalidInput: 'Invalid input. Please check your entry and try again.',
    unexpectedError: 'An unexpected error occurred. Please try again.',
    saveFailed: 'Failed to save changes. Please try again.',
    loadFailed: 'Failed to load data. Please refresh the page.',
  },
};

/**
 * Get user-friendly validation message for Zod errors
 */
export function getZodErrorMessage(error: any): string {
  if (error.errors && Array.isArray(error.errors) && error.errors.length > 0) {
    return error.errors[0].message;
  }
  return 'Validation failed. Please check your input.';
}

/**
 * Format multiple validation errors into a single message
 */
export function formatValidationErrors(errors: Record<string, string[]>): string {
  const messages: string[] = [];
  
  Object.entries(errors).forEach(([field, fieldErrors]) => {
    if (fieldErrors.length > 0) {
      messages.push(`${field}: ${fieldErrors[0]}`);
    }
  });
  
  return messages.join(' | ');
}

/**
 * Check if error is a validation error
 */
export function isValidationError(error: unknown): boolean {
  if (error instanceof Error) {
    return error.message.includes('validation') || 
           error.message.includes('invalid') ||
           error.message.includes('required');
  }
  return false;
}
