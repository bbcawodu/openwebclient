import { computeBackoffDelayMs, defaultSleep } from '@openwebclient/backend-contract/httpRetry';
import type { PluginInstallContext, Unsubscribe } from '@openwebclient/core/types';
import type {
  CreateQoeBeaconTransportOptions,
  QoeBeaconRecord,
  QoeBeaconTransport,
} from './types.ts';

export type {
  CreateQoeBeaconTransportOptions,
  QoeBeaconRecord,
  QoeBeaconTransport,
} from './types.ts';

const DEFAULT_QOE_EVENTS = [
  'playback:stall',
  'playback:recovered',
  'playback:gap-jumped',
  'playback:bitrate-changed',
  'playback:evicted',
  'playback:error',
  'drm:error',
] as const;

/**
 * Batched Mux/OTel-style QoE beacon transport with retry backoff and unload-safe sendBeacon flush.
 */
export function createQoeBeaconTransport({
  endpointUrl,
  fetchImpl = typeof fetch !== 'undefined' ? (u, init) => fetch(u, init) : null,
  sendBeaconImpl = typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function'
    ? navigator.sendBeacon.bind(navigator)
    : null,
  batchSize = 10,
  maxQueueSize = 500,
  flushIntervalMs = 15000,
  maxRetries = 2,
  baseDelayMs = 200,
  sleepImpl = defaultSleep,
  windowRef = typeof window !== 'undefined' ? window : null,
}: CreateQoeBeaconTransportOptions): QoeBeaconTransport {
  if (!endpointUrl) {
    throw new TypeError('createQoeBeaconTransport: endpointUrl is required');
  }

  const queue: QoeBeaconRecord[] = [];
  let unsubscribers: Unsubscribe[] = [];
  let timerId: ReturnType<typeof setInterval> | null = null;
  let sentCount = 0;
  let failedCount = 0;
  let droppedCount = 0;

  async function postBatch(batch: QoeBeaconRecord[]): Promise<boolean> {
    if (typeof fetchImpl !== 'function') return false;

    const body = JSON.stringify({ events: batch });

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      try {
        const res = await fetchImpl(endpointUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
          keepalive: true,
        });
        if (res.ok) return true;
      } catch {
        // Retry with backoff
      }
      if (attempt < maxRetries) {
        await sleepImpl(computeBackoffDelayMs(attempt, { baseDelayMs }));
      }
    }

    return false;
  }

  async function flush({ useBeacon = false } = {}): Promise<{ sent: number; failed: number }> {
    if (queue.length === 0) return { sent: 0, failed: 0 };
    const batch = queue.splice(0, queue.length);

    if (useBeacon && typeof sendBeaconImpl === 'function') {
      const ok = sendBeaconImpl(endpointUrl, JSON.stringify({ events: batch }));
      if (ok) {
        sentCount += batch.length;
        return { sent: batch.length, failed: 0 };
      }
    }

    const ok = await postBatch(batch);
    if (ok) {
      sentCount += batch.length;
      return { sent: batch.length, failed: 0 };
    }
    failedCount += batch.length;
    return { sent: 0, failed: batch.length };
  }

  function enqueue(eventName: string, payload: unknown): number {
    if (maxQueueSize > 0 && queue.length >= maxQueueSize) {
      queue.shift();
      droppedCount += 1;
    }
    queue.push({ eventName, timestamp: Date.now(), payload });
    if (queue.length >= batchSize) void flush();
    return queue.length;
  }

  const handleUnload = (): void => { void flush({ useBeacon: true }); };

  return Object.freeze({
    name: 'qoe-beacon-transport',
    enqueue,
    flush,
    getPendingCount: () => queue.length,
    getStats: () => ({ sentCount, failedCount, pendingCount: queue.length, droppedCount }),

    install(context: PluginInstallContext = { eventBus: null, store: null }) {
      const { eventBus } = context;
      if (eventBus) {
        for (const eventName of DEFAULT_QOE_EVENTS) {
          unsubscribers.push(eventBus.on(eventName, (payload) => enqueue(eventName, payload)));
        }
      }

      if (flushIntervalMs > 0) {
        timerId = setInterval(() => { void flush(); }, flushIntervalMs);
        if (typeof timerId === 'object' && 'unref' in timerId && typeof timerId.unref === 'function') {
          timerId.unref();
        }
      }

      windowRef?.addEventListener?.('beforeunload', handleUnload);
      windowRef?.addEventListener?.('pagehide', handleUnload);
    },

    destroy() {
      if (timerId !== null) { clearInterval(timerId); timerId = null; }
      for (const unsub of unsubscribers) unsub();
      unsubscribers = [];
      windowRef?.removeEventListener?.('beforeunload', handleUnload);
      windowRef?.removeEventListener?.('pagehide', handleUnload);
    },
  });
}
