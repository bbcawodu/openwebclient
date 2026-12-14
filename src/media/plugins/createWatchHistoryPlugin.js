const DEFAULT_CHECKPOINT_INTERVAL_MS = 30000;

/**
 * Self-registering watch-history plugin (RFC-001 §4.4 & §8.2).
 * - Tier-A fatal TypeError on missing required config at factory time.
 * - Tier-B non-fatal warning + early return on malformed runtime checkpoint payloads.
 * - Unload-safe flush with idempotency guard and symmetric listener cleanup.
 */
export function createWatchHistoryPlugin(config) {
  if (!config || typeof config.reportProgress !== 'function') {
    throw new TypeError(
      'createWatchHistoryPlugin: config must contain reportProgress function',
    );
  }

  const intervalMs = Number.isFinite(config.intervalMs)
    ? config.intervalMs
    : DEFAULT_CHECKPOINT_INTERVAL_MS;
  const targetWindow =
    config.windowRef ?? (typeof window !== 'undefined' ? window : null);

  let lastReportedSecond = -1;
  let latestPayload = null;
  let timerId = null;
  let unloadSent = false;
  let unsubscribers = [];

  async function submitProgress(payload) {
    if (!payload || typeof payload !== 'object') {
      console.warn(
        new TypeError('setPlaybackProgress: action must include payload'),
      );
      return null;
    }
    if (!payload.videoId) {
      console.warn(
        new TypeError(
          `setPlaybackProgress: payload must contain videoId, payload: ${JSON.stringify(payload)}`,
        ),
      );
      return null;
    }
    if (!Number.isFinite(payload.checkpoint)) {
      console.warn(
        new TypeError(
          `setPlaybackProgress: checkpoint must be a finite number, payload: ${JSON.stringify(payload)}`,
        ),
      );
      return null;
    }

    const flooredSecond = Math.floor(payload.checkpoint);
    if (flooredSecond <= 0 || flooredSecond === lastReportedSecond) {
      return null;
    }
    lastReportedSecond = flooredSecond;

    try {
      return await config.reportProgress({
        videoId: payload.videoId,
        checkpointSec: flooredSecond,
        durationSec: payload.durationSec,
        audioLocale: payload.audioLocale,
      });
    } catch (error) {
      console.error(
        `Error setting playback progress for video ${payload.videoId}:`,
        error,
      );
      return null;
    }
  }

  function handleUnloadFlush() {
    if (unloadSent || !latestPayload) return;
    unloadSent = true;
    // Unload-safe best-effort progress flush (RFC-001 §8.2)
    submitProgress(latestPayload);
  }

  return Object.freeze({
    name: 'watch-history',
    submitProgress,

    install({ eventBus } = {}) {
      if (eventBus) {
        unsubscribers.push(
          eventBus.on('playback:timeupdate', function onPlaybackTimeUpdate(ev) {
            latestPayload = {
              videoId: ev?.itemId ?? ev?.videoId,
              checkpoint: ev?.positionSec ?? ev?.currentTime,
              durationSec: ev?.durationSec,
              audioLocale: ev?.audioLocale,
            };
          }),
        );
        unsubscribers.push(
          eventBus.on('playback:ended', function onPlaybackEnded(ev) {
            submitProgress({
              videoId: ev?.itemId ?? ev?.videoId,
              checkpoint: ev?.durationSec ?? ev?.positionSec,
              durationSec: ev?.durationSec,
            });
          }),
        );
      }

      if (intervalMs > 0) {
        timerId = setInterval(function flushWatchHistoryTick() {
          if (latestPayload) {
            submitProgress(latestPayload);
          }
        }, intervalMs);
        if (typeof timerId?.unref === 'function') {
          timerId.unref();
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
