import { HttpApiError } from './httpErrors.ts';
import {
  RETRYABLE_HTTP_STATUSES,
  computeBackoffDelayMs,
  defaultSleep,
} from './httpRetry.ts';
import type { HttpRequestOptions, JsonHttpRequest } from './types.ts';

export { HttpApiError } from './httpErrors.ts';

/** Minimal Fetch `Response` subset consumed by the DI JSON HTTP client. */
export interface HttpResponseLike {
  ok: boolean;
  status: number;
  headers?: { get?(name: string): string | null };
  json(): Promise<unknown>;
}

export type FetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string; signal?: AbortSignal },
) => Promise<HttpResponseLike>;

/** Configuration for `createJsonHttpClient` including origin, headers, 401 refresh, timeout, and retry backoff. */
export interface CreateJsonHttpClientOptions {
  origin?: string;
  fetchImpl?: FetchLike | null;
  errorPrefix?: string;
  getHeaders?: (opts: { auth: boolean }) => Record<string, string>;
  onUnauthorized?: (() => Promise<boolean>) | null;
  timeoutMs?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  sleepImpl?: (ms: number) => Promise<void>;
  rng?: () => number;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

function buildRequestUrl(
  normalizedOrigin: string,
  pathname: string,
  query?: HttpRequestOptions['query'],
): string {
  const url = new URL(`${normalizedOrigin}${pathname}`);
  if (!query) return url.toString();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

/**
 * Resilient JSON HTTP client for DI backend adapters (RFC-003 §2.6).
 * Provides single-flight 401 token refresh, AbortSignal/timeout bounds,
 * domain-distinguishable `HttpApiError` with preserved `cause`, and full-jitter backoff.
 */
export function createJsonHttpClient({
  origin,
  fetchImpl,
  errorPrefix = 'HTTP',
  getHeaders = () => ({}),
  onUnauthorized = null,
  timeoutMs = 15000,
  maxRetries = 2,
  baseDelayMs = 200,
  maxDelayMs = 4000,
  sleepImpl = defaultSleep,
  rng = Math.random,
}: CreateJsonHttpClientOptions = {}): JsonHttpRequest {
  const normalizedOrigin = String(origin || '').replace(/\/+$/, '');
  let inflightRefresh: Promise<boolean> | null = null;

  async function runSingleFlightRefresh(): Promise<boolean> {
    if (!onUnauthorized) return false;
    if (!inflightRefresh) {
      inflightRefresh = Promise.resolve()
        .then(() => onUnauthorized())
        .catch(() => false)
        .finally(() => {
          inflightRefresh = null;
        });
    }
    return inflightRefresh;
  }

  async function executeAttempt(
    url: string,
    method: string,
    headers: Record<string, string>,
    body: unknown,
    signal: AbortSignal | undefined,
    effectiveTimeoutMs: number,
  ): Promise<HttpResponseLike> {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const onExternalAbort = () => controller?.abort();
    if (signal && controller) {
      if (signal.aborted) controller.abort();
      else signal.addEventListener('abort', onExternalAbort, { once: true });
    }

    const timer =
      controller && effectiveTimeoutMs > 0
        ? setTimeout(() => controller.abort(), effectiveTimeoutMs)
        : null;

    try {
      return await fetchImpl!(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        ...(controller ? { signal: controller.signal } : {}),
      });
    } finally {
      if (timer !== null) clearTimeout(timer);
      if (signal && controller) signal.removeEventListener('abort', onExternalAbort);
    }
  }

  return async function request<T = Record<string, unknown>>(
    method: string,
    pathname: string,
    { body, query, auth = true, signal, timeoutMs: reqTimeoutMs }: HttpRequestOptions = {},
  ): Promise<T> {
    if (typeof fetchImpl !== 'function') {
      throw new HttpApiError(`${errorPrefix} adapter requires a fetch implementation.`, {
        status: 0,
        code: `${errorPrefix}_NO_FETCH`,
        domain: errorPrefix,
        retryable: false,
      });
    }

    const url = buildRequestUrl(normalizedOrigin, pathname, query);
    const effectiveTimeoutMs = reqTimeoutMs ?? timeoutMs;
    let didRefresh = false;

    for (let attempt = 0; ; attempt += 1) {
      const headers: Record<string, string> = {
        accept: 'application/json',
        ...getHeaders({ auth }),
      };
      if (body !== undefined) headers['content-type'] = 'application/json';

      let res: HttpResponseLike;
      try {
        res = await executeAttempt(url, method, headers, body, signal, effectiveTimeoutMs);
      } catch (networkErr: unknown) {
        if (signal?.aborted || isAbortError(networkErr)) {
          throw new HttpApiError(`${errorPrefix} API ${method} ${pathname} aborted`, {
            status: 408,
            code: `${errorPrefix}_ABORTED`,
            domain: errorPrefix,
            retryable: false,
            cause: networkErr,
          });
        }

        if (attempt < maxRetries) {
          await sleepImpl(computeBackoffDelayMs(attempt, { baseDelayMs, maxDelayMs, rng }));
          continue;
        }

        throw new HttpApiError(`${errorPrefix} API ${method} ${pathname} network failure`, {
          status: 0,
          code: `${errorPrefix}_NETWORK_ERROR`,
          domain: errorPrefix,
          retryable: true,
          cause: networkErr,
        });
      }

      if (res.status === 401 && auth && onUnauthorized && !didRefresh) {
        didRefresh = true;
        if (await runSingleFlightRefresh()) continue;
      }

      if (!res.ok) {
        const retryable = RETRYABLE_HTTP_STATUSES.has(res.status);
        if (retryable && attempt < maxRetries) {
          const retryAfterHeader = res.headers?.get?.('retry-after') ?? null;
          await sleepImpl(
            computeBackoffDelayMs(attempt, { baseDelayMs, maxDelayMs, retryAfterHeader, rng }),
          );
          continue;
        }

        throw new HttpApiError(`${errorPrefix} API ${method} ${pathname} failed (${res.status})`, {
          status: res.status,
          code: `${errorPrefix}_HTTP_${res.status}`,
          domain: errorPrefix,
          retryable,
        });
      }

      if (res.status === 204) return null as unknown as T;
      const contentType = res.headers?.get?.('content-type') || '';
      if (contentType && !contentType.includes('json')) return null as unknown as T;
      return (await res.json()) as T;
    }
  };
}
