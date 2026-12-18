import {
  BusinessRestrictionErrorCodes,
  createBusinessRestrictionError,
} from '@openwebclient/core/errorManager/index';
import type { EventBus, PluginInstallContext, Unsubscribe } from '@openwebclient/core/types';
import type {
  StreamKeepAlivePlugin,
  StreamKeepAlivePluginConfig,
  StreamLeaseResult,
} from './types.ts';

export type {
  StreamKeepAlivePlugin,
  StreamKeepAlivePluginConfig,
  StreamLeaseResult,
} from './types.ts';

export function createStreamKeepAlivePlugin(
  config: StreamKeepAlivePluginConfig,
): StreamKeepAlivePlugin {
  if (!config || typeof config.renewLease !== 'function') {
    throw new TypeError('createStreamKeepAlivePlugin: config must contain renewLease function');
  }

  const intervalMs = Number.isFinite(config.intervalMs) ? (config.intervalMs as number) : 30000;
  const targetWindow = config.windowRef ?? (typeof window !== 'undefined' ? window : null);

  let active = false;
  let evicted = false;
  let itemId: string | null = null;
  let sessionToken: string | null = null;
  let positionSec = 0;

  let renewalCount = 0;
  let timerId: ReturnType<typeof setInterval> | null = null;
  let activeBus: EventBus | null = null;
  let unsubscribers: Unsubscribe[] = [];

  const stopTimer = (): void => {
    if (timerId !== null) { clearInterval(timerId); timerId = null; }
  };

  function handleEviction(currentId: string, message: string, detail: Record<string, unknown>): void {
    evicted = true;
    active = false;
    stopTimer();

    activeBus?.emit('player:concurrency-limit', { itemId: currentId, ...detail });
    activeBus?.emit('playback:evicted', { itemId: currentId, ...detail });

    config.errorManager?.report(
      createBusinessRestrictionError({
        code: BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED,
        message,
        routePath: `/watch/${currentId}`,
      }),
    );
  }

  async function tick(): Promise<StreamLeaseResult | null> {
    if (!active || !itemId || evicted) return null;
    try {
      const res = await config.renewLease({ itemId, sessionToken, positionSec });
      if (!res.ok || res.evicted) {
        handleEviction(itemId, res.reason || 'Concurrent stream limit reached on this account.', { ...res });
        return res;
      }
      renewalCount += 1;
      activeBus?.emit('playback:lease-renewed', { itemId, renewalCount, ...res });
      return res;
    } catch (error: unknown) {
      const status = (error as { status?: number })?.status;
      if (status === 409) {
        handleEviction(itemId, 'Another device claimed your active stream slot.', { status: 409 });
      }
      return { ok: false, evicted: status === 409 };
    }
  }

  async function releaseNow(): Promise<void> {
    stopTimer();
    if (!active || !itemId) return;

    const releasingId = itemId;
    const releasingToken = sessionToken;
    active = false;
    itemId = null;
    sessionToken = null;

    try {
      await config.releaseLease?.({ itemId: releasingId, sessionToken: releasingToken, positionSec });
      activeBus?.emit('playback:lease-released', { itemId: releasingId });
    } catch {
      // Best-effort lease release on unload
    }
  }

  const handleUnload = (): void => { void releaseNow(); };

  return Object.freeze({
    name: 'stream-keep-alive',
    tick,
    releaseNow,
    getLeaseState: () => ({ active, itemId, evicted, renewalCount }),

    install(context: PluginInstallContext = { eventBus: null, store: null }) {
      activeBus = context.eventBus;

      if (activeBus) {
        unsubscribers.push(
          activeBus.on<{ itemId?: string; playbackInfo?: { sessionToken?: string } }>('playback:loaded', (ev) => {
            if (!ev?.itemId) return;

            itemId = ev.itemId;
            sessionToken = ev.playbackInfo?.sessionToken ?? null;
            positionSec = 0;
            evicted = false;
            active = true;

            stopTimer();
            if (intervalMs > 0) {
              timerId = setInterval(() => { void tick(); }, intervalMs);
              if (typeof timerId === 'object' && 'unref' in timerId && typeof timerId.unref === 'function') {
                timerId.unref();
              }
            }
          }),
          activeBus.on<{ positionSec?: number }>('playback:timeupdate', (ev) => {
            if (typeof ev?.positionSec === 'number') positionSec = ev.positionSec;
          }),
          activeBus.on('playback:stopped', () => { void releaseNow(); }),
          activeBus.on('playback:ended', () => { void releaseNow(); }),
        );
      }

      targetWindow?.addEventListener?.('beforeunload', handleUnload);
      targetWindow?.addEventListener?.('pagehide', handleUnload);
    },

    destroy() {
      void releaseNow();
      for (const unsub of unsubscribers) unsub();
      unsubscribers = [];
      targetWindow?.removeEventListener?.('beforeunload', handleUnload);
      targetWindow?.removeEventListener?.('pagehide', handleUnload);
    },
  });
}
