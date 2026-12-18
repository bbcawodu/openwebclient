import type { EventBus } from '@openwebclient/core/types';
import type { TizenAvPlayApiLike, TizenAvPlayDriver } from './tizenAvPlayTypes.ts';

export type { TizenAvPlayApiLike, TizenAvPlayDriver, TizenAvPlayListener } from './tizenAvPlayTypes.ts';

/**
 * Samsung Tizen `webapis.avplay` native player driver fallback for legacy
 * Tizen 3/4 Smart TV WebViews where Chromium MSE playback is unreliable.
 */
export function createTizenAvPlayDriver(options: {
  avplay?: TizenAvPlayApiLike | null;
  eventBus?: EventBus | null;
  displayRect?: { x: number; y: number; width: number; height: number };
} = {}): TizenAvPlayDriver {
  const {
    avplay = null,
    eventBus = null,
    displayRect = { x: 0, y: 0, width: 1920, height: 1080 },
  } = options;

    let activeUrl = '';
  let currentTimeSec = 0;
  let opened = false;
  let suspended = false;

  function safeCloseHandle(): void {
    if (!opened || !avplay) return;
    try { avplay.stop(); } catch { /* ignore AVPlay INVALID_STATE on stop */ }
    try { avplay.close(); } catch { /* ignore AVPlay INVALID_STATE on close */ }
    opened = false;
    suspended = false;
  }

  async function load(
    streamUrl: string,
    drm?: { type: 'PLAYREADY' | 'WIDEVINE'; licenseServer: string; customData?: string },
  ): Promise<void> {
    if (!avplay) throw new Error('Tizen AVPlay API is not available on this host');
    safeCloseHandle();

    activeUrl = streamUrl;
    avplay.open(streamUrl);
    opened = true;
    avplay.setDisplayRect?.(displayRect.x, displayRect.y, displayRect.width, displayRect.height);

    if (drm && avplay.setDrm) {
      avplay.setDrm(
        drm.type,
        'SetProperties',
        JSON.stringify({
          LicenseServer: drm.licenseServer,
          ...(drm.customData ? { CustomData: drm.customData } : {}),
        }),
      );
    }

    avplay.setListener({
      onbufferingstart: () => eventBus?.emit('avplay:buffering', { buffering: true }),
      onbufferingprogress: (pct) => eventBus?.emit('avplay:buffering-progress', { percent: pct }),
      onbufferingcomplete: () => eventBus?.emit('avplay:buffering', { buffering: false }),
      oncurrentplaytime: (ms) => {
        currentTimeSec = Math.max(0, ms / 1000);
        eventBus?.emit('avplay:timeupdate', { currentTimeSec });
      },
      onstreamcompleted: () => eventBus?.emit('avplay:ended', {}),
      onerror: (code) => eventBus?.emit('avplay:error', { code }),
    });

    try {
      await new Promise<void>((resolve, reject) => {
        avplay.prepareAsync(resolve, (err) => reject(err instanceof Error ? err : new Error(String(err))));
      });
    } catch (err: unknown) {
      safeCloseHandle();
      throw err;
    }
  }

  function play(): void { avplay?.play(); }
  function pause(): void { avplay?.pause(); }

  function suspend(): void {
    if (!opened || !avplay || suspended) return;
    suspended = true;
    try {
      if (typeof avplay.suspend === 'function') avplay.suspend();
      else avplay.pause();
      eventBus?.emit('avplay:suspended', { currentTimeSec });
    } catch { /* ignore suspend state mismatch */ }
  }

  function restore(): void {
    if (!opened || !avplay || !suspended) return;
    suspended = false;
    try {
      if (typeof avplay.restore === 'function') {
        avplay.restore(activeUrl, Math.round(currentTimeSec * 1000), false);
      } else {
        avplay.play();
      }
      eventBus?.emit('avplay:restored', { currentTimeSec });
    } catch { /* ignore restore state mismatch */ }
  }

  function seekToSec(sec: number): void {
    const ms = Math.max(0, Math.round(sec * 1000));
    currentTimeSec = ms / 1000;
    avplay?.seekTo(ms);
  }

  function stop(): void {
    if (!opened || !avplay) return;
    try { avplay.stop(); } catch { /* ignore AVPlay INVALID_STATE */ }
  }

  function destroy(): void {
    safeCloseHandle();
  }

  return Object.freeze({
    available: Boolean(avplay),
    load,
    play,
    pause,
    seekToSec,
    suspend,
    restore,
    stop,
    destroy,
    getCurrentTimeSec: () => currentTimeSec,
  });
}
