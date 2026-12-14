import type {
  PluginDescriptor,
  PluginInstallContext,
  Unsubscribe,
} from '../../core/types.ts';

const DEFAULT_CHECKPOINT_INTERVAL_MS = 30000;

export interface WatchProgressPayload {
  videoId?: string | null;
  checkpoint?: number;
  durationSec?: number;
  audioLocale?: string;
}

export interface WatchHistoryPluginConfig {
  reportProgress(args: {
    videoId: string;
    checkpointSec: number;
    durationSec?: number;
    audioLocale?: string;
  }): Promise<unknown> | unknown;
  intervalMs?: number;
  windowRef?: Pick<Window, 'addEventListener' | 'removeEventListener'> | null;
}

export interface WatchHistoryPlugin extends PluginDescriptor {
  submitProgress(payload: WatchProgressPayload | null | undefined): Promise<unknown>;
}

export function createWatchHistoryPlugin(config: WatchHistoryPluginConfig): WatchHistoryPlugin {
  if (!config || typeof config.reportProgress !== 'function') {
    throw new TypeError('createWatchHistoryPlugin: config must contain reportProgress function');
  }

  const intervalMs = Number.isFinite(config.intervalMs)
    ? (config.intervalMs as number)
    : DEFAULT_CHECKPOINT_INTERVAL_MS;
  const targetWindow = config.windowRef ?? (typeof window !== 'undefined' ? window : null);

  let lastReportedSecond = -1;
  let latestPayload: WatchProgressPayload | null = null;
  let timerId: ReturnType<typeof setInterval> | null = null;
  let unloadSent = false;
  let unsubscribers: Unsubscribe[] = [];

  async function submitProgress(payload: WatchProgressPayload | null | undefined): Promise<unknown> {
    if (!payload || typeof payload !== 'object') {
      console.warn(new TypeError('setPlaybackProgress: action must include payload'));
      return null;
    }
    if (!payload.videoId) {
      console.warn(
        new TypeError(`setPlaybackProgress: payload must contain videoId, payload: ${JSON.stringify(payload)}`),
      );
      return null;
    }
    if (!Number.isFinite(payload.checkpoint)) {
      console.warn(
        new TypeError(`setPlaybackProgress: checkpoint must be a finite number, payload: ${JSON.stringify(payload)}`),
      );
      return null;
    }

    const flooredSecond = Math.floor(payload.checkpoint as number);
    if (flooredSecond <= 0 || flooredSecond === lastReportedSecond) return null;
    lastReportedSecond = flooredSecond;

    try {
      return await config.reportProgress({
        videoId: payload.videoId,
        checkpointSec: flooredSecond,
        durationSec: payload.durationSec,
        audioLocale: payload.audioLocale,
      });
    } catch (error: unknown) {
      console.error(`Error setting playback progress for video ${payload.videoId}:`, error);
      return null;
    }
  }

  function handleUnloadFlush(): void {
    if (unloadSent || !latestPayload) return;
    unloadSent = true;
    void submitProgress(latestPayload);
  }

  return Object.freeze({
    name: 'watch-history',
    submitProgress,

    install(context: PluginInstallContext = { eventBus: null, store: null }) {
      const { eventBus } = context;
      if (eventBus) {
        unsubscribers.push(
          eventBus.on<{ itemId?: string; videoId?: string; positionSec?: number; currentTime?: number; durationSec?: number; audioLocale?: string }>(
            'playback:timeupdate',
            (ev) => {
              latestPayload = {
                videoId: ev?.itemId ?? ev?.videoId,
                checkpoint: ev?.positionSec ?? ev?.currentTime,
                durationSec: ev?.durationSec,
                audioLocale: ev?.audioLocale,
              };
            },
          ),
          eventBus.on<{ itemId?: string; videoId?: string; durationSec?: number; positionSec?: number }>(
            'playback:ended',
            (ev) => {
              void submitProgress({
                videoId: ev?.itemId ?? ev?.videoId,
                checkpoint: ev?.durationSec ?? ev?.positionSec,
                durationSec: ev?.durationSec,
              });
            },
          ),
        );
      }

      if (intervalMs > 0) {
        timerId = setInterval(() => {
          if (latestPayload) void submitProgress(latestPayload);
        }, intervalMs);
        if (typeof (timerId as unknown as { unref?: () => void })?.unref === 'function') {
          (timerId as unknown as { unref: () => void }).unref();
        }
      }

      if (targetWindow?.addEventListener) {
        targetWindow.addEventListener('beforeunload', handleUnloadFlush);
        targetWindow.addEventListener('unload', handleUnloadFlush);
      }
    },

    destroy() {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      for (const unsub of unsubscribers) {
        if (typeof unsub === 'function') unsub();
      }
      unsubscribers = [];
      if (targetWindow?.removeEventListener) {
        targetWindow.removeEventListener('beforeunload', handleUnloadFlush);
        targetWindow.removeEventListener('unload', handleUnloadFlush);
      }
    },
  });
}
