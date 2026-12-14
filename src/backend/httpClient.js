/**
 * Shared JSON HTTP client helper for DI backend adapters.
 * Centralizes URL query serialization, JSON parsing, and structured HTTP errors.
 */
export function createJsonHttpClient({
  origin,
  fetchImpl,
  errorPrefix = 'HTTP',
  getHeaders = () => ({}),
} = {}) {
  const normalizedOrigin = String(origin || '').replace(/\/+$/, '');

  return async function request(method, pathname, { body, query, auth = true } = {}) {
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

    const headers = {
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
      const err = new Error(`${errorPrefix} API ${method} ${pathname} failed (${res.status})`);
      err.status = res.status;
      err.code = `${errorPrefix}_HTTP_${res.status}`;
      throw err;
    }
    if (res.status === 204) return null;

    const contentType = res.headers?.get?.('content-type') || '';
    if (contentType && !contentType.includes('json')) return null;
    return res.json();
  };
}
