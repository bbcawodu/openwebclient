import type { PrefetchedResource } from '@openwebclient/media-core';

/** Minimal lookup contract shared with `PrefetchCoordinator` for Shaka cache hits. */
export interface PrefetchCacheLookupLike {
  consumeCached(url: string): PrefetchedResource | null;
}

/** Synthetic Shaka NetworkingEngine response payload served synchronously from LRU cache. */
export interface ShakaPrefetchedResponse {
  readonly uri: string;
  readonly originalUri: string;
  readonly data: ArrayBuffer;
  readonly headers: Readonly<Record<string, string>>;
  readonly fromCache: true;
}

/**
 * Resolves a manifest or init-segment URI synchronously from the predictive prefetch LRU cache,
 * returning a Shaka-compatible response object (0ms network RTT) or `null` on cache miss.
 */
export function resolvePrefetchedShakaResponse(
  cache: PrefetchCacheLookupLike | null | undefined,
  uri: string,
): ShakaPrefetchedResponse | null {
  if (!cache || !uri) return null;

  const hit = cache.consumeCached(uri);
  if (!hit) return null;

  const copy = new Uint8Array(hit.bytes.byteLength);
  copy.set(hit.bytes);

  return Object.freeze({
    uri,
    originalUri: uri,
    data: copy.buffer,
    headers: Object.freeze({ 'content-type': hit.contentType }),
    fromCache: true,
  });
}

/** Wraps an async Shaka network loader so fresh pre-warmed manifest/init bytes short-circuit network fetch. */
export function wrapShakaRequestWithPrefetchCache<TResponse>(
  cache: PrefetchCacheLookupLike | null | undefined,
  fallbackLoader: (uri: string) => Promise<TResponse>,
): (uri: string) => Promise<TResponse | ShakaPrefetchedResponse> {
  return async function loadWithPrefetch(uri: string): Promise<TResponse | ShakaPrefetchedResponse> {
    const cached = resolvePrefetchedShakaResponse(cache, uri);
    if (cached) return cached;

    return fallbackLoader(uri);
  };
}
