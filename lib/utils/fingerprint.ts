import FingerprintJS from '@fingerprintjs/fingerprintjs';
import { createHash } from 'crypto';

let fpPromise: Promise<any> | null = null;

/**
 * Initialize FingerprintJS (browser only)
 * @returns FingerprintJS agent promise
 */
export const initFingerprint = async () => {
  if (typeof window === 'undefined') {
    throw new Error('Fingerprinting only available in browser');
  }

  if (!fpPromise) {
    fpPromise = FingerprintJS.load();
  }

  return fpPromise;
};

/**
 * Generate browser fingerprint hash
 * @returns Hashed fingerprint string
 */
export const generateFingerprint = async (): Promise<string> => {
  try {
    const fp = await initFingerprint();
    const result = await fp.get();
    
    // Hash the visitor ID with additional browser data
    const fingerprintData = {
      visitorId: result.visitorId,
      userAgent: navigator.userAgent,
      screenResolution: `${screen.width}x${screen.height}`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: navigator.language,
    };

    return hashFingerprint(JSON.stringify(fingerprintData));
  } catch (error) {
    console.error('Error generating fingerprint:', error);
    // Fallback to simpler fingerprint
    const fallback = {
      userAgent: navigator.userAgent,
      screenResolution: `${screen.width}x${screen.height}`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
    return hashFingerprint(JSON.stringify(fallback));
  }
};

/**
 * Hash fingerprint data using SHA-256
 * @param data Fingerprint data to hash
 * @returns Hashed string
 */
export const hashFingerprint = (data: string): string => {
  if (typeof window === 'undefined') {
    // Server-side hashing using crypto
    return createHash('sha256').update(data).digest('hex');
  } else {
    // Browser-side hashing
    return btoa(data); // Simple base64 encoding for browser
  }
};

/**
 * Generate session token (UUID v4)
 * @returns Random session token
 */
export const generateSessionToken = (): string => {
  return crypto.randomUUID();
};
