/** Structured options for constructing a domain-distinguishable `HttpApiError`. */
export interface HttpApiErrorOptions {
  status: number;
  code: string;
  domain: string;
  retryable: boolean;
  cause?: unknown;
}

/**
 * Domain-distinguishable HTTP error preserving status, machine-readable code,
 * retryability, and root `cause` (RFC-003 §2.6).
 */
export class HttpApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly domain: string;
  readonly retryable: boolean;
  override readonly cause?: unknown;

  constructor(message: string, options: HttpApiErrorOptions) {
    super(message);
    this.name = 'HttpApiError';
    this.status = options.status;
    this.code = options.code;
    this.domain = options.domain;
    this.retryable = options.retryable;

    if (options.cause !== undefined) {
      this.cause = options.cause;
    }
  }
}

/** Extracts an HTTP status code from either the root error object or its nested `cause`. */
export function extractErrorStatus(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null;

  const rec = error as { status?: unknown; cause?: unknown };
  if (typeof rec.status === 'number' && Number.isFinite(rec.status)) {
    return rec.status;
  }

  if (rec.cause && typeof rec.cause === 'object') {
    const causeStatus = (rec.cause as { status?: unknown }).status;
    if (typeof causeStatus === 'number' && Number.isFinite(causeStatus)) {
      return causeStatus;
    }
  }

  return null;
}

/**
 * Classifies terminal 4xx auth failures (excluding 408 timeout and 429 rate-limit)
 * so transient 5xx/429/network outages never wipe a user's session (RFC-003 §2.6).
 */
export function isTerminalAuthFailure(error: unknown): boolean {
  const status = extractErrorStatus(error);
  if (status === null) return false;
  return status >= 400 && status < 500 && status !== 408 && status !== 429;
}

/** Options for bounded-timeout text fetching outside UI components. */
export interface FetchTextOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
  fetchImpl?: (url: string, init?: { signal?: AbortSignal }) => Promise<{ ok: boolean; text(): Promise<string> }>;
}

/** Fetches a UTF-8 text resource (manifest, VTT/ASS subtitle) with explicit timeout/abort bounds. */
export async function fetchTextWithTimeout(
  url: string,
  {
    timeoutMs = 8000,
    signal,
    fetchImpl = typeof fetch === 'function' ? (u, init) => fetch(u, init) : undefined,
  }: FetchTextOptions = {},
): Promise<string | null> {
  if (!url || typeof fetchImpl !== 'function') return null;

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const onExternalAbort = () => controller?.abort();
  if (signal && controller) {
    if (signal.aborted) return null;
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timer =
    controller && timeoutMs > 0
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    const res = await fetchImpl(url, controller ? { signal: controller.signal } : undefined);
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    if (timer !== null) clearTimeout(timer);
    if (signal && controller) signal.removeEventListener('abort', onExternalAbort);
  }
}
