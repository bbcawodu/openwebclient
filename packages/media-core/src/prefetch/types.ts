import type { EventBus } from '@openwebclient/core/types';

/** Cached manifest or init-segment byte payload stored inside the bounded prefetch LRU. */
export interface PrefetchedResource {
  readonly url: string;
  readonly contentType: string;
  readonly bytes: Uint8Array;
  readonly fetchedAtMs: number;
  readonly expiresAtMs: number;
  readonly sizeBytes: number;
}

/** Injectable binary fetch contract with `AbortSignal` support for instant blur cancellation. */
export type PrefetchFetchLike = (
  url: string,
  init?: { method?: string; signal?: AbortSignal },
) => Promise<{
  ok: boolean;
  status: number;
  headers?: { get?(name: string): string | null };
  arrayBuffer(): Promise<ArrayBuffer>;
}>;

/** Minimal DOM document subset for injecting deduplicated `<link rel="preconnect">` hints. */
export interface PreconnectDocumentLike {
  head?: { appendChild(node: unknown): unknown } | null;
  createElement?(tagName: string): { rel: string; href: string; crossOrigin?: string };
}

/** Stream manifest & optional init-segment coordinates queued for predictive pre-warming. */
export interface PrefetchTarget {
  readonly itemId: string;
  readonly manifestUrl: string;
  readonly initSegmentUrl?: string;
}

/** Configuration contract for `createPrefetchCoordinator`. */
export interface PrefetchCoordinatorOptions {
  readonly dwellMs?: number;
  readonly lowMemoryMode?: boolean;
  readonly maxBytes?: number;
  readonly ttlMs?: number;
  readonly maxPreconnectOrigins?: number;
  readonly fetchImpl?: PrefetchFetchLike | null;
  readonly documentTarget?: PreconnectDocumentLike | null;
  readonly eventBus?: EventBus | null;
  readonly now?: () => number;
}

/** Telemetry counters reported by `PrefetchCoordinator.getStats()`. */
export interface PrefetchStats {
  readonly entries: number;
  readonly currentBytes: number;
  readonly maxBytes: number;
  readonly hits: number;
  readonly misses: number;
  readonly evictions: number;
  readonly fetchesStarted: number;
  readonly fetchesAborted: number;
  readonly preconnectedOrigins: number;
}

/** Focus-intent & next-episode predictive network/manifest pre-warming controller. */
export interface PrefetchCoordinator {
  scheduleFocusPrefetch(target: PrefetchTarget): void;
  cancelPendingFocus(): void;
  prewarmNextEpisode(target: PrefetchTarget): Promise<boolean>;
  shouldTriggerNextEpisode(positionSec: number, durationSec: number, leadSec?: number): boolean;
  getCached(url: string): PrefetchedResource | null;
  consumeCached(url: string): PrefetchedResource | null;
  getStats(): PrefetchStats;
  clear(): void;
  destroy(): void;
}
