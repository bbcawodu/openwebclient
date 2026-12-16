import type { EventBus } from '@openwebclient/core/types';

/** Event callback table registered with Samsung Tizen `webapis.avplay.setListener`. */
export interface TizenAvPlayListener {
  onbufferingstart?(): void;
  onbufferingprogress?(percent: number): void;
  onbufferingcomplete?(): void;
  oncurrentplaytime?(currentTimeMs: number): void;
  onstreamcompleted?(): void;
  onerror?(eventType: string): void;
}

/** Structural contract for the Samsung Tizen `webapis.avplay` native media API. */
export interface TizenAvPlayApiLike {
  open(url: string): void;
  setDisplayRect?(x: number, y: number, width: number, height: number): void;
  setDrm?(drmType: 'PLAYREADY' | 'WIDEVINE', operation: 'SetProperties', param: string): void;
  setListener(listener: TizenAvPlayListener): void;
  prepareAsync(onSuccess: () => void, onError: (err: unknown) => void): void;
  play(): void;
  pause(): void;
  seekTo(ms: number, onSuccess?: () => void, onError?: (err: unknown) => void): void;
  stop(): void;
  close(): void;
  getDuration?(): number;
}

/** Normalized playback driver wrapping Samsung Tizen AVPlay with seconds-based controls. */
export interface TizenAvPlayDriver {
  readonly available: boolean;
  load(streamUrl: string, drm?: { type: 'PLAYREADY' | 'WIDEVINE'; licenseServer: string; customData?: string }): Promise<void>;
  play(): void;
  pause(): void;
  seekToSec(sec: number): void;
  stop(): void;
  destroy(): void;
  getCurrentTimeSec(): number;
}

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

  let currentTimeSec = 0;
  let opened = false;

  async function load(
    streamUrl: string,
    drm?: { type: 'PLAYREADY' | 'WIDEVINE'; licenseServer: string; customData?: string },
  ): Promise<void> {
    if (!avplay) throw new Error('Tizen AVPlay API is not available on this host');
    if (opened) {
      avplay.stop();
      avplay.close();
    }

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

    await new Promise<void>((resolve, reject) => {
      avplay.prepareAsync(resolve, (err) => reject(err instanceof Error ? err : new Error(String(err))));
    });
  }

  function play(): void { avplay?.play(); }
  function pause(): void { avplay?.pause(); }

  function seekToSec(sec: number): void {
    const ms = Math.max(0, Math.round(sec * 1000));
    currentTimeSec = ms / 1000;
    avplay?.seekTo(ms);
  }

  function stop(): void {
    if (!opened || !avplay) return;
    avplay.stop();
  }

  function destroy(): void {
    if (!opened || !avplay) return;
    avplay.stop();
    avplay.close();
    opened = false;
  }

  return Object.freeze({
    available: Boolean(avplay),
    load,
    play,
    pause,
    seekToSec,
    stop,
    destroy,
    getCurrentTimeSec: () => currentTimeSec,
  });
}
