import {
  RETRYABLE_HTTP_STATUSES,
  computeBackoffDelayMs,
  defaultSleep,
} from './httpRetry.ts';
import type { HttpRequestOptions, JsonHttpRequest } from './types.ts';

/** Minimal Fetch `Response` subset consumed by the DI JSON HTTP client. */
export interface HttpResponseLike {
  ok: boolean;
  status: number;
  headers?: { get?(name: string): string | null };
  json(): Promise<unknown>;
}

export type FetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<HttpResponseLike>;

/** Configuration for `createJsonHttpClient` including origin, headers, 401 refresh, and retry backoff. */
export interface CreateJsonHttpClientOptions {
  origin?: string;
  fetchImpl?: FetchLike | null;
  errorPrefix?: string;
  getHeaders?: (opts: { auth: boolean }) => Record<string, string>;
  onUnauthorized?: (() => Promise<boolean>) | null;
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  sleepImpl?: (ms: number) => Promise<void>;
  rng?: () => number;
}

/** Structured non-2xx HTTP error carrying status code and backend-prefixed error code. */
export interface HttpApiError extends Error {
  status: number;
  code: string;
}

/**
 * Resilient JSON HTTP client for DI backend adapters.
 * Provides single-flight 401 token refresh + replay and exponential backoff with jitter.
 */
export function createJsonHttpClient({
  origin,
  fetchImpl,
  errorPrefix = 'HTTP',
  getHeaders = () => ({}),
  onUnauthorized = null,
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

  return async function request<T = Record<string, unknown>>(
    method: string,
    pathname: string,
    { body, query, auth = true }: HttpRequestOptions = {},
  ): Promise<T> {
    if (typeof fetchImpl !== 'function') {
      throw new Error(`${errorPrefix} adapter requires a fetch implementation.`);
    }

    const url = new URL(`${normalizedOrigin}${pathname}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null && value !== '') {
          url.searchParams.set(key, String(value));
        }
      }
    }

    let didRefresh = false;
    for (let attempt = 0; ; attempt += 1) {
      const headers: Record<string, string> = {
        accept: 'application/json',
        ...getHeaders({ auth }),
      };
      if (body !== undefined) headers['content-type'] = 'application/json';

      let res: HttpResponseLike;
      try {
        res = await fetchImpl(url.toString(), {
          method,
          headers,
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
      } catch (networkErr: unknown) {
        if (attempt < maxRetries) {
          await sleepImpl(computeBackoffDelayMs(attempt, { baseDelayMs, maxDelayMs, rng }));
          continue;
        }
        throw networkErr;
      }

      if (res.status === 401 && auth && onUnauthorized && !didRefresh) {
        didRefresh = true;
        if (await runSingleFlightRefresh()) continue;
      }

      if (!res.ok) {
        if (RETRYABLE_HTTP_STATUSES.has(res.status) && attempt < maxRetries) {
          const retryAfterHeader = res.headers?.get?.('retry-after') ?? null;
          await sleepImpl(
            computeBackoffDelayMs(attempt, { baseDelayMs, maxDelayMs, retryAfterHeader, rng }),
          );
          continue;
        }

        const err = new Error(
          `${errorPrefix} API ${method} ${pathname} failed (${res.status})`,
        ) as HttpApiError;
        err.status = res.status;
        err.code = `${errorPrefix}_HTTP_${res.status}`;
        throw err;
      }

      if (res.status === 204) return null as unknown as T;
      const contentType = res.headers?.get?.('content-type') || '';
      if (contentType && !contentType.includes('json')) return null as unknown as T;
      return (await res.json()) as T;
    }
  };
}
