/**
 * T187: Input sanitization with DOMPurify for XSS prevention
 * 
 * Purpose: Sanitize user-generated content to prevent XSS attacks
 * - Strip malicious scripts and HTML tags
 * - Allow safe formatting (optional)
 * - Works on both client and server (isomorphic)
 * 
 * Usage: Import and call sanitizeInput() before displaying user content
 */

import DOMPurify from 'isomorphic-dompurify';

/**
 * Sanitize user input (strict mode - plain text only)
 * Removes all HTML tags and scripts
 */
export function sanitizeInput(input: string): string {
  if (!input) return '';
  
  // Strip all HTML tags
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [], // No HTML tags allowed
    ALLOWED_ATTR: [], // No attributes allowed
    KEEP_CONTENT: true, // Keep text content
  });
}

/**
 * Sanitize HTML content (allow safe formatting)
 * Allows basic formatting tags but strips scripts
 */
export function sanitizeHtml(html: string): string {
  if (!html) return '';
  
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
    ALLOWED_URI_REGEXP: /^(?:https?|mailto):/i, // Only allow http(s) and mailto links
  });
}

/**
 * Sanitize poll question (strip HTML, preserve newlines)
 */
export function sanitizePollQuestion(question: string): string {
  if (!question) return '';
  
  // First sanitize to remove HTML
  const sanitized = sanitizeInput(question);
  
  // Trim and normalize whitespace
  return sanitized.trim().replace(/\s+/g, ' ');
}

/**
 * Sanitize poll choice (plain text only)
 */
export function sanitizePollChoice(choice: string): string {
  if (!choice) return '';
  
  // Strip HTML and trim
  const sanitized = sanitizeInput(choice);
  return sanitized.trim();
}

/**
 * Sanitize array of choices
 */
export function sanitizePollChoices(choices: string[]): string[] {
  return choices.map(sanitizePollChoice).filter(Boolean); // Remove empty strings
}

/**
 * Sanitize URL (prevent javascript: protocol)
 */
export function sanitizeUrl(url: string): string {
  if (!url) return '';
  
  try {
    const parsed = new URL(url);
    // Only allow http(s) protocols
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '#';
    }
    return url;
  } catch {
    // Invalid URL
    return '#';
  }
}

/**
 * Sanitize email (basic validation)
 */
export function sanitizeEmail(email: string): string {
  if (!email) return '';
  
  // Strip HTML first
  const sanitized = sanitizeInput(email);
  
  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(sanitized)) {
    return '';
  }
  
  return sanitized.toLowerCase().trim();
}

/**
 * Sanitize object recursively (for API responses)
 */
export function sanitizeObject<T extends Record<string, any>>(obj: T): T {
  const sanitized: any = {};
  
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeInput(value);
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map(item =>
        typeof item === 'string' ? sanitizeInput(item) :
        typeof item === 'object' ? sanitizeObject(item) :
        item
      );
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value);
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized as T;
}

/**
 * Check if string contains potential XSS
 */
export function containsXss(input: string): boolean {
  if (!input) return false;
  
  // Check for common XSS patterns
  const xssPatterns = [
    /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi, // Event handlers like onclick=
    /<iframe/gi,
    /<embed/gi,
    /<object/gi,
  ];
  
  return xssPatterns.some(pattern => pattern.test(input));
}

/**
 * Escape HTML entities (alternative to DOMPurify for display)
 */
export function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  
  return text.replace(/[&<>"']/g, char => map[char]);
}

/**
 * Unescape HTML entities
 */
export function unescapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#039;': "'",
  };
  
  return text.replace(/&(?:amp|lt|gt|quot|#039);/g, entity => map[entity]);
}
