import type { PrefetchedResource } from './types.ts';

/** Byte-capped, TTL-enforcing LRU cache preventing Smart TV memory bloat during rail prefetching. */
export interface BoundedPrefetchCache {
  get(url: string): PrefetchedResource | null;
  consume(url: string): PrefetchedResource | null;
  set(url: string, contentType: string, bytes: Uint8Array): boolean;
  clear(): void;
  getStats(): { entries: number; currentBytes: number; maxBytes: number; hits: number; misses: number; evictions: number };
}

/** Creates a byte-capped LRU cache with strict TTL expiration and eviction telemetry. */
export function createBoundedPrefetchCache(options: {
  maxBytes: number;
  ttlMs: number;
  now?: () => number;
}): BoundedPrefetchCache {
  const maxBytes = Math.max(1024, Math.floor(options.maxBytes));
  const ttlMs = Math.max(1000, Math.floor(options.ttlMs));
  const now = options.now ?? (() => Date.now());

  const map = new Map<string, PrefetchedResource>();
  let currentBytes = 0;
  let hits = 0;
  let misses = 0;
  let evictions = 0;

  function deleteKey(url: string): void {
    const existing = map.get(url);
    if (!existing) return;
    currentBytes = Math.max(0, currentBytes - existing.sizeBytes);
    map.delete(url);
  }

  function evictOldest(): void {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) return;
    deleteKey(oldestKey);
    evictions += 1;
  }

  function lookup(url: string, removeOnHit: boolean): PrefetchedResource | null {
    const entry = map.get(url);
    if (!entry) {
      misses += 1;
      return null;
    }

    if (now() > entry.expiresAtMs) {
      deleteKey(url);
      misses += 1;
      return null;
    }

    hits += 1;
    if (removeOnHit) {
      deleteKey(url);
    } else {
      map.delete(url);
      map.set(url, entry);
    }

    return entry;
  }

  function set(url: string, contentType: string, bytes: Uint8Array): boolean {
    const sizeBytes = bytes.byteLength;
    if (sizeBytes === 0 || sizeBytes > maxBytes) return false;

    if (map.has(url)) deleteKey(url);
    while (currentBytes + sizeBytes > maxBytes && map.size > 0) evictOldest();
    if (currentBytes + sizeBytes > maxBytes) return false;

    const fetchedAtMs = now();
    map.set(url, Object.freeze({ url, contentType, bytes, fetchedAtMs, expiresAtMs: fetchedAtMs + ttlMs, sizeBytes }));
    currentBytes += sizeBytes;
    return true;
  }

  return Object.freeze({
    get: (url: string) => lookup(url, false),
    consume: (url: string) => lookup(url, true),
    set,
    clear() {
      map.clear();
      currentBytes = 0;
    },
    getStats: () => Object.freeze({ entries: map.size, currentBytes, maxBytes, hits, misses, evictions }),
  });
}
