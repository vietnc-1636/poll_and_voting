/**
 * T185: Middleware with CSRF protection and security headers
 * T189: Content Security Policy headers
 * 
 * Purpose: Enhance application security at the edge
 * - CSRF protection for state-changing requests
 * - Security headers (CSP, X-Frame-Options, etc.)
 * - Rate limiting headers
 * - Authentication checks
 * 
 * Usage: Automatically applied to all routes by Next.js
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function proxy(request: NextRequest) {
  // T185: CSRF Protection
  // For state-changing requests (POST, PUT, DELETE, PATCH), verify origin matches host
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method)) {
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    
    // Check if origin header exists and matches host (same-origin policy)
    if (origin) {
      const originUrl = new URL(origin);
      if (originUrl.host !== host) {
        console.warn(`CSRF attempt detected: origin=${origin}, host=${host}`);
        return new NextResponse(
          JSON.stringify({
            success: false,
            error: 'CSRF validation failed',
            code: 'CSRF_ERROR',
          }),
          {
            status: 403,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }
    }
  }

  // Update Supabase session (authentication)
  const response = await updateSession(request);

  // T189: Add Content Security Policy headers
  const cspHeader = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://cdn.vercel-insights.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://*.supabase.co https://*.upstash.io https://cdn.vercel-insights.com",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "base-uri 'self'",
    "upgrade-insecure-requests",
  ].join('; ');

  // Set security headers
  const headers = new Headers(response.headers);
  
  // CSP header
  headers.set('Content-Security-Policy', cspHeader);
  
  // Prevent clickjacking
  headers.set('X-Frame-Options', 'DENY');
  
  // Prevent MIME type sniffing
  headers.set('X-Content-Type-Options', 'nosniff');
  
  // Enable XSS protection
  headers.set('X-XSS-Protection', '1; mode=block');
  
  // Referrer policy
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Permissions policy (restrict features)
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), interest-cohort=()'
  );
  
  // HSTS (Strict-Transport-Security) - enforce HTTPS
  if (process.env.NODE_ENV === 'production') {
    headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    );
  }

  return new NextResponse(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
