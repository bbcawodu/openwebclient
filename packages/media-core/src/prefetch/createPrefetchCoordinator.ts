import { createBoundedPrefetchCache } from './lruByteCache.ts';
import type {
  PreconnectDocumentLike,
  PrefetchCoordinator,
  PrefetchCoordinatorOptions,
  PrefetchFetchLike,
  PrefetchTarget,
} from './types.ts';

const TV_DEFAULT_MAX_BYTES = 4 * 1024 * 1024;
const DESKTOP_DEFAULT_MAX_BYTES = 16 * 1024 * 1024;
const DEFAULT_DWELL_MS = 180;
const DEFAULT_TTL_MS = 30_000;
const DEFAULT_MAX_PRECONNECT = 6;

/**
 * Creates a focus-intent & next-episode predictive network/manifest pre-warmer with
 * dwell debouncing, `<link rel="preconnect">` hints, `AbortController` blur cancel, and TV-safe LRU caps.
 */
export function createPrefetchCoordinator(
  options: PrefetchCoordinatorOptions = {},
): PrefetchCoordinator {
  const dwellMs = Math.max(0, options.dwellMs ?? DEFAULT_DWELL_MS);
  const maxBytes = options.maxBytes ?? (options.lowMemoryMode ? TV_DEFAULT_MAX_BYTES : DESKTOP_DEFAULT_MAX_BYTES);
  const ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
  const maxPreconnect = Math.max(0, options.maxPreconnectOrigins ?? DEFAULT_MAX_PRECONNECT);

  const eventBus = options.eventBus ?? null;
  const now = options.now ?? (() => Date.now());
  const fetchFn: PrefetchFetchLike | null =
    options.fetchImpl !== undefined ? options.fetchImpl : (typeof fetch === 'function' ? (u, init) => fetch(u, init) : null);
  const doc: PreconnectDocumentLike | null =
    options.documentTarget !== undefined ? options.documentTarget : (typeof document !== 'undefined' ? document : null);

  const cache = createBoundedPrefetchCache({ maxBytes, ttlMs, now });
  const preconnected = new Set<string>();
  let dwellTimer: ReturnType<typeof setTimeout> | null = null;
  let activeFocusAbort: AbortController | null = null;

  let activeNextAbort: AbortController | null = null;
  let fetchesStarted = 0;
  let fetchesAborted = 0;
  let destroyed = false;

  function injectPreconnect(url: string): void {
    let origin: string | null = null;
    try {
      const parsed = new URL(url);
      origin = parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.origin : null;
    } catch { origin = null; }
    if (!origin || preconnected.has(origin) || preconnected.size >= maxPreconnect) return;
    if (!doc?.head || typeof doc.createElement !== 'function') return;

    const link = doc.createElement('link');
    link.rel = 'preconnect';
    link.href = origin;
    link.crossOrigin = 'anonymous';
    doc.head.appendChild(link);
    preconnected.add(origin);
  }

  async function fetchIntoCache(url: string, signal?: AbortSignal): Promise<boolean> {
    if (destroyed || !url || !fetchFn) return false;
    if (cache.get(url)) return true;

    injectPreconnect(url);
    fetchesStarted += 1;

    try {
      const res = await fetchFn(url, signal ? { method: 'GET', signal } : { method: 'GET' });
      if (!res.ok || signal?.aborted) return false;

      const bytes = new Uint8Array(await res.arrayBuffer());
      const contentType = res.headers?.get?.('content-type') || 'application/octet-stream';
      const stored = cache.set(url, contentType, bytes);
      if (stored) eventBus?.emit('prefetch:warmed', { url, sizeBytes: bytes.byteLength });
      return stored;
    } catch {
      if (signal?.aborted) {
        fetchesAborted += 1;
        eventBus?.emit('prefetch:aborted', { url });
      }
      return false;
    }
  }

  function cancelPendingFocus(): void {
    if (dwellTimer !== null) { clearTimeout(dwellTimer); dwellTimer = null; }
    if (activeFocusAbort) { activeFocusAbort.abort(); activeFocusAbort = null; }
  }

  async function executeTargetPrefetch(target: PrefetchTarget, controller: AbortController): Promise<boolean> {
    const okManifest = await fetchIntoCache(target.manifestUrl, controller.signal);
    if (okManifest && target.initSegmentUrl && !controller.signal.aborted) {
      await fetchIntoCache(target.initSegmentUrl, controller.signal);
    }
    return okManifest;
  }

  function scheduleFocusPrefetch(target: PrefetchTarget): void {
    if (destroyed || !target?.manifestUrl) return;
    cancelPendingFocus();

    const run = (): void => {
      dwellTimer = null;
      const controller = new AbortController();
      activeFocusAbort = controller;
      void executeTargetPrefetch(target, controller).finally(() => {
        if (activeFocusAbort === controller) activeFocusAbort = null;
      });
    };

    if (dwellMs === 0) { run(); return; }
    dwellTimer = setTimeout(run, dwellMs);
  }

  async function prewarmNextEpisode(target: PrefetchTarget): Promise<boolean> {
    if (destroyed || !target?.manifestUrl) return false;
    if (activeNextAbort) activeNextAbort.abort();

    const controller = new AbortController();
    activeNextAbort = controller;
    try {
      return await executeTargetPrefetch(target, controller);
    } finally {
      if (activeNextAbort === controller) activeNextAbort = null;
    }
  }

  function shouldTriggerNextEpisode(positionSec: number, durationSec: number, leadSec = 30): boolean {
    if (!Number.isFinite(positionSec) || !Number.isFinite(durationSec) || durationSec <= 0) return false;
    return durationSec - positionSec <= Math.max(5, leadSec) && positionSec < durationSec;
  }

  function destroy(): void {
    destroyed = true;
    cancelPendingFocus();
    if (activeNextAbort) { activeNextAbort.abort(); activeNextAbort = null; }
    cache.clear();
  }

  return Object.freeze({
    scheduleFocusPrefetch, cancelPendingFocus, prewarmNextEpisode, shouldTriggerNextEpisode,
    getCached: (url: string) => cache.get(url), consumeCached: (url: string) => cache.consume(url),
    getStats: () => Object.freeze({ ...cache.getStats(), fetchesStarted, fetchesAborted, preconnectedOrigins: preconnected.size }),
    clear: () => cache.clear(), destroy,
  });
}
