import crypto from 'node:crypto';
import path from 'node:path';

export const MAX_PHOTO_ID = 30;
export const DEFAULT_TOKEN_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const MEDIA_REQUEST_HEADER = 'MidnightSky';

/**
 * Strictly parses a memory photo ID against an integer allowlist (1..30).
 * Rejects path traversal strings, filenames, leading zeros, decimals, and out-of-range IDs.
 */
export function parseAllowedPhotoId(raw: string): number | null {
  if (typeof raw !== 'string') return null;
  if (!/^(?:[1-9]|[12]\d|30)$/.test(raw)) return null;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_PHOTO_ID) return null;
  return parsed;
}

/**
 * Resolves a validated photo ID to an absolute path strictly confined inside `photosDir`.
 */
export function resolveConfinedPhotoPath(photosDir: string, photoId: number): string | null {
  if (!Number.isInteger(photoId) || photoId < 1 || photoId > MAX_PHOTO_ID) return null;
  const baseDir = path.resolve(photosDir);
  const filename = `${String(photoId).padStart(2, '0')}.jpg`;
  const resolved = path.resolve(baseDir, filename);
  if (!resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}

/**
 * Signs a short-lived HMAC-SHA256 media session token.
 * Format: `<base64url(payload)>.<base64url(hmac)>`
 */
export function signMediaToken(
  secret: Buffer,
  nowMs: number = Date.now(),
  ttlMs: number = DEFAULT_TOKEN_TTL_MS,
): string {
  const payload = JSON.stringify({
    exp: nowMs + ttlMs,
    n: crypto.randomBytes(12).toString('base64url'),
  });
  const encodedPayload = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encodedPayload).digest('base64url');
  return `${encodedPayload}.${sig}`;
}

/**
 * Verifies signature (constant-time) and expiration of a signed media token.
 */
export function verifyMediaToken(
  token: string,
  secret: Buffer,
  nowMs: number = Date.now(),
): boolean {
  if (typeof token !== 'string' || !token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return false;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return false;

  try {
    const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      exp?: unknown;
    };
    if (typeof decoded.exp !== 'number' || !Number.isFinite(decoded.exp)) return false;
    return decoded.exp > nowMs;
  } catch {
    return false;
  }
}

export interface MediaRequestHeaders {
  'x-requested-with'?: string | string[];
  'sec-fetch-mode'?: string | string[];
  'sec-fetch-dest'?: string | string[];
  'sec-fetch-site'?: string | string[];
  origin?: string | string[];
  host?: string | string[];
  'x-forwarded-host'?: string | string[];
}

function firstHeader(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return (value[0] ?? '').trim();
  return (value ?? '').trim();
}

/**
 * Validates that a media token or photo fetch originates from our own app's JS fetch call
 * rather than direct browser URL navigation, `<img src>` hotlinking, or cross-site scraping.
 */
export function isAllowedMediaRequest(headers: MediaRequestHeaders): {
  allowed: boolean;
  reason?: string;
} {
  const xrw = firstHeader(headers['x-requested-with']);
  if (xrw !== MEDIA_REQUEST_HEADER) {
    return { allowed: false, reason: 'missing_app_header' };
  }

  const fetchMode = firstHeader(headers['sec-fetch-mode']).toLowerCase();
  if (fetchMode === 'navigate') {
    return { allowed: false, reason: 'direct_navigation_blocked' };
  }

  const fetchDest = firstHeader(headers['sec-fetch-dest']).toLowerCase();
  if (fetchDest === 'document' || fetchDest === 'iframe' || fetchDest === 'image') {
    return { allowed: false, reason: 'direct_embed_blocked' };
  }

  const fetchSite = firstHeader(headers['sec-fetch-site']).toLowerCase();
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return { allowed: false, reason: 'cross_site_blocked' };
  }

  const origin = firstHeader(headers.origin);
  if (origin) {
    const forwardedHost = firstHeader(headers['x-forwarded-host']).split(',')[0]?.trim();
    const expectedHost = (forwardedHost || firstHeader(headers.host)).toLowerCase();
    if (expectedHost) {
      try {
        const originHost = new URL(origin).host.toLowerCase();
        if (originHost !== expectedHost) {
          return { allowed: false, reason: 'origin_mismatch' };
        }
      } catch {
        return { allowed: false, reason: 'invalid_origin' };
      }
    }
  }

  return { allowed: true };
}

/**
 * Lightweight in-memory sliding-window rate limiter per client IP to block automated photo scraping.
 */
export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, number[]>();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  public allow(key: string, nowMs: number = Date.now()): boolean {
    const cutoff = nowMs - this.windowMs;
    const prev = this.buckets.get(key) ?? [];
    const fresh = prev.filter((ts) => ts > cutoff);

    if (fresh.length >= this.maxRequests) {
      this.buckets.set(key, fresh);
      return false;
    }

    fresh.push(nowMs);
    this.buckets.set(key, fresh);

    // Periodically prune stale IP keys so memory stays bounded
    if (this.buckets.size > 500) {
      for (const [k, list] of this.buckets.entries()) {
        if (list.length === 0 || list[list.length - 1] <= cutoff) {
          this.buckets.delete(k);
        }
      }
    }

    return true;
  }
}
