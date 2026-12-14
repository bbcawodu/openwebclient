import type { HttpRequestOptions, JsonHttpRequest } from './types.ts';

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

export interface CreateJsonHttpClientOptions {
  origin?: string;
  fetchImpl?: FetchLike | null;
  errorPrefix?: string;
  getHeaders?: (opts: { auth: boolean }) => Record<string, string>;
}

export interface HttpApiError extends Error {
  status: number;
  code: string;
}

/**
 * Shared JSON HTTP client helper for DI backend adapters.
 * Centralizes URL query serialization, JSON parsing, and structured HTTP errors.
 */
export function createJsonHttpClient({
  origin,
  fetchImpl,
  errorPrefix = 'HTTP',
  getHeaders = () => ({}),
}: CreateJsonHttpClientOptions = {}): JsonHttpRequest {
  const normalizedOrigin = String(origin || '').replace(/\/+$/, '');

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

    const headers: Record<string, string> = {
      accept: 'application/json',
      ...getHeaders({ auth }),
    };
    if (body !== undefined) {
      headers['content-type'] = 'application/json';
    }

    const res = await fetchImpl(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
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
  };
}
