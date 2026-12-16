export const RETRYABLE_HTTP_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

/** Tuning parameters (in milliseconds) and RNG hook for full-jitter exponential retry backoff. */
export interface BackoffOptions {
  baseDelayMs?: number;
  maxDelayMs?: number;
  retryAfterHeader?: string | null;
  rng?: () => number;
}

export function parseRetryAfterMs(headerValue: string | null | undefined): number | null {
  if (!headerValue) return null;

  const trimmed = headerValue.trim();
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.round(seconds * 1000);
  }

  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    return Math.max(0, dateMs - Date.now());
  }

  return null;
}

/**
 * Full-jitter exponential backoff honoring HTTP `Retry-After` when provided.
 */
export function computeBackoffDelayMs(
  attempt: number,
  {
    baseDelayMs = 200,
    maxDelayMs = 4000,
    retryAfterHeader = null,
    rng = Math.random,
  }: BackoffOptions = {},
): number {
  const retryAfter = parseRetryAfterMs(retryAfterHeader);
  if (retryAfter !== null) {
    return Math.min(maxDelayMs, Math.max(0, retryAfter));
  }
  const cap = Math.min(maxDelayMs, baseDelayMs * 2 ** Math.max(0, attempt));
  return Math.round(cap * Math.max(0, Math.min(1, rng())));
}

export function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
