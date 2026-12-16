import type { EventBus, FeatureFlags } from '@openwebclient/core/types';

/** Payload returned by a remote feature-flag fetcher with optional conditional ETag metadata. */
export interface RemoteFlagFetchResult {
  flags: Record<string, unknown>;
  etag?: string | null;
  notModified?: boolean;
}

/** TTL-cached remote flag synchronizer writing fetched overrides into `FeatureFlags`. */
export interface RemoteFeatureFlagSync {
  sync(options?: { force?: boolean }): Promise<{
    updated: boolean;
    source: 'remote' | 'cache' | 'fallback';
    flags: Record<string, unknown>;
  }>;
  getLastSyncAt(): number | null;
}

/**
 * Remote feature-flag sync adapter (Firebase Remote Config / CDN JSON compatible)
 * with TTL cache, conditional ETag support, and offline fallback into `FeatureFlags`.
 */
export function createRemoteFeatureFlagSync(options: {
  featureFlags: Pick<FeatureFlags, 'setOverride' | 'getAll'>;
  fetcher: (ctx: { etag: string | null }) => Promise<RemoteFlagFetchResult>;
  eventBus?: EventBus | null;
  ttlMs?: number;
  now?: () => number;
}): RemoteFeatureFlagSync {
  const {
    featureFlags,
    fetcher,
    eventBus = null,
    ttlMs = 60_000,
    now = () => Date.now(),
  } = options;

  let lastSyncAt: number | null = null;
  let lastEtag: string | null = null;

  async function sync(opts: { force?: boolean } = {}): Promise<{
    updated: boolean;
    source: 'remote' | 'cache' | 'fallback';
    flags: Record<string, unknown>;
  }> {
    const currentNow = now();
    if (!opts.force && lastSyncAt !== null && currentNow - lastSyncAt < ttlMs) {
      return { updated: false, source: 'cache', flags: featureFlags.getAll() };
    }

    try {
      const result = await fetcher({ etag: lastEtag });
      lastSyncAt = currentNow;
      if (result.etag !== undefined) lastEtag = result.etag;
      if (result.notModified) {
        return { updated: false, source: 'cache', flags: featureFlags.getAll() };
      }

      for (const [key, value] of Object.entries(result.flags || {})) {
        featureFlags.setOverride(key, value);
      }

      const snapshot = featureFlags.getAll();
      eventBus?.emit('flags:remote-synced', { etag: lastEtag, count: Object.keys(result.flags || {}).length });
      return { updated: true, source: 'remote', flags: snapshot };
    } catch (error: unknown) {
      eventBus?.emit('flags:remote-sync-error', {
        message: error instanceof Error ? error.message : String(error),
      });
      return { updated: false, source: 'fallback', flags: featureFlags.getAll() };
    }
  }

  return Object.freeze({
    sync,
    getLastSyncAt: () => lastSyncAt,
  });
}
