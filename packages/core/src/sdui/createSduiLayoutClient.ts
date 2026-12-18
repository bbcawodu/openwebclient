import { createPersistedStorage } from '../web/persistedStorage.ts';
import { validateSduiDocument } from './validateSduiDocument.ts';
import type {
  SduiClientOptions,
  SduiFetchImpl,
  SduiFetchResponseLike,
  SduiFetchResult,
  SduiFetchSource,
  SduiLayoutClient,
  SduiPageDocument,
} from './types.ts';

interface CachedSduiRecord {
  readonly document: SduiPageDocument;
  readonly etag: string;
  readonly fetchedAt: number;
  readonly ttlMs: number;
}

function readHeader(headers: SduiFetchResponseLike['headers'], name: string): string | null {
  if (!headers) return null;
  if (typeof (headers as { get?: unknown }).get === 'function') return (headers as { get(k: string): string | null }).get(name);

  const map = headers as Readonly<Record<string, string>>;
  const k = Object.keys(map).find((x) => x.toLowerCase() === name.toLowerCase());
  return k ? (map[k] ?? null) : null;
}

const makeResult = (
  ok: boolean,
  source: SduiFetchSource,
  document: SduiPageDocument | null,
  etag: string | null,
  stale: boolean,
  errors: readonly string[] = [],
  revalidationPromise?: Promise<SduiFetchResult>,
): SduiFetchResult =>
  Object.freeze({ ok, source, document, etag, stale, errors: Object.freeze([...errors]), ...(revalidationPromise ? { revalidationPromise } : {}) });

/**
 * Creates an ETag (`If-None-Match`) + Stale-While-Revalidate (SWR) SDUI layout client
 * backed by quota-safe persistence and deterministic offline fallback.
 */
export function createSduiLayoutClient(options: SduiClientOptions): SduiLayoutClient {
  if (!options?.endpointUrl?.trim()) throw new TypeError('endpointUrl is required.');

  const endpointUrl = options.endpointUrl.trim();
  const cacheKey = options.cacheKey?.trim() || 'sdui:layout:default';
  const defaultTtlMs = Math.max(0, options.defaultTtlMs ?? 60_000);
  const now = options.now ?? (() => Date.now());

  const storage = options.storage ?? createPersistedStorage({ namespace: 'openclient-sdui', now });
  const staticFallback = options.staticFallbackDocument ?? null;
  const fetchImpl: SduiFetchImpl | undefined =
    options.fetchImpl ?? (typeof fetch === 'function' ? (u, init) => fetch(u, init) : undefined);

  const readCached = (): CachedSduiRecord | null => {
    const rec = storage.get<CachedSduiRecord | null>(cacheKey, null);
    return rec?.document ? rec : null;
  };

  const fallback = (cached: CachedSduiRecord | null, errors: readonly string[]): SduiFetchResult =>
    cached
      ? makeResult(true, 'cache-fallback', cached.document, cached.etag, true, errors)
      : staticFallback
        ? makeResult(true, 'static-fallback', staticFallback, staticFallback.etag, true, errors)
        : makeResult(false, 'static-fallback', null, null, true, errors);

  async function fetchNetwork(cached: CachedSduiRecord | null, signal?: AbortSignal): Promise<SduiFetchResult> {
    if (!fetchImpl) return fallback(cached, ['Fetch API unavailable.']);

    const headers: Record<string, string> = { Accept: 'application/json', ...(cached?.etag ? { 'If-None-Match': cached.etag } : {}) };

    try {
      const res = await fetchImpl(endpointUrl, { headers, ...(signal ? { signal } : {}) });
      if (res.status === 304 && cached) {
        storage.set(cacheKey, { ...cached, fetchedAt: now() });
        return makeResult(true, 'not-modified', cached.document, cached.etag, false);
      }

      if (res.status >= 400 || res.ok === false) return fallback(cached, [`HTTP ${res.status}`]);

      const validated = validateSduiDocument(await res.json());
      if (!validated.ok) return fallback(cached, validated.errors);

      const etag = readHeader(res.headers, 'etag')?.trim() || validated.document.etag;
      const ttlMs = typeof validated.document.ttlSeconds === 'number' ? validated.document.ttlSeconds * 1000 : defaultTtlMs;
      storage.set<CachedSduiRecord>(cacheKey, { document: validated.document, etag, fetchedAt: now(), ttlMs });
      return makeResult(true, 'network', validated.document, etag, false);
    } catch (err) {
      return fallback(cached, [err instanceof Error ? err.message : String(err)]);
    }
  }

  async function fetchLayout(opts: { readonly forceNetwork?: boolean; readonly signal?: AbortSignal } = {}): Promise<SduiFetchResult> {
    const cached = readCached();
    if (!opts.forceNetwork && cached) {
      return now() - cached.fetchedAt < cached.ttlMs
        ? makeResult(true, 'cache-swr', cached.document, cached.etag, false)
        : makeResult(true, 'cache-swr', cached.document, cached.etag, true, [], fetchNetwork(cached, opts.signal));
    }

    return fetchNetwork(cached, opts.signal);
  }

  return Object.freeze({ getCached: () => readCached()?.document ?? null, fetchLayout, clearCache: () => storage.remove(cacheKey) });
}
