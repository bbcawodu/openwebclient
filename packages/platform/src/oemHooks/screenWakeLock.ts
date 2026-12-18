import type { EventBus } from '@openwebclient/core/types';

/** Structural W3C `WakeLockSentinel` subset returned by `navigator.wakeLock.request('screen')`. */
export interface WakeLockSentinelLike {
  released?: boolean;
  release(): Promise<void>;
  addEventListener?(type: string, fn: () => void): void;
  removeEventListener?(type: string, fn: () => void): void;
}

/** Structural W3C `navigator.wakeLock` API subset. */
export interface NavigatorWakeLockLike {
  request(type: 'screen'): Promise<WakeLockSentinelLike>;
}

/** Structural Samsung Tizen `webapis.appcommon` screensaver toggle API. */
export interface TizenAppCommonLike {
  setScreenSaver(state: number): void;
}

/** Structural document visibility subset for automatic W3C Wake Lock re-acquisition. */
export interface WakeLockDocumentLike {
  hidden?: boolean;
  visibilityState?: string;
  addEventListener?(type: string, fn: () => void): void;
  removeEventListener?(type: string, fn: () => void): void;
}

/** Controller preventing Smart TV / mobile dimming and timer throttling during active playback. */
export interface ScreenWakeLockController {
  isActive(): boolean;
  acquire(): Promise<boolean>;
  release(): Promise<void>;
  destroy(): Promise<void>;
}

const TIZEN_SCREENSAVER_OFF = 0;
const TIZEN_SCREENSAVER_ON = 1;

/**
 * Prevents Smart TV / mobile dimming and background timer throttling during long-form video playback
 * via W3C Screen Wake Lock API (with automatic `visibilitychange` re-acquire) or Tizen `webapis.appcommon`.
 */
export function createScreenWakeLockController(options: {
  eventBus?: EventBus | null;
  wakeLockApi?: NavigatorWakeLockLike | null;
  tizenAppCommon?: TizenAppCommonLike | null;
  documentTarget?: WakeLockDocumentLike | null;
} = {}): ScreenWakeLockController {
  const { eventBus = null } = options;
  const globalNav = typeof navigator !== 'undefined'
    ? (navigator as Navigator & { wakeLock?: NavigatorWakeLockLike })
    : null;
  const wakeLockApi = options.wakeLockApi !== undefined ? options.wakeLockApi : (globalNav?.wakeLock ?? null);
  const tizenAppCommon = options.tizenAppCommon ?? null;
  const doc: WakeLockDocumentLike | null =
    options.documentTarget !== undefined
      ? options.documentTarget
      : (typeof document !== 'undefined' ? document : null);

  let desired = false;
  let active = false;
  let sentinel: WakeLockSentinelLike | null = null;
  let listening = false;

  const onVisibilityChange = (): void => {
    const visible = !doc?.hidden && doc?.visibilityState !== 'hidden';
    if (visible && desired && !active) void acquire();
  };

  function ensureVisibilityHook(): void {
    if (listening || !doc?.addEventListener) return;
    doc.addEventListener('visibilitychange', onVisibilityChange);
    listening = true;
  }

  async function acquire(): Promise<boolean> {
    desired = true;
    ensureVisibilityHook();

    if (tizenAppCommon && typeof tizenAppCommon.setScreenSaver === 'function') {
      try {
        tizenAppCommon.setScreenSaver(TIZEN_SCREENSAVER_OFF);
        active = true;
        eventBus?.emit('platform:wakelock-acquired', { backend: 'tizen-appcommon' });
        return true;
      } catch {
        // Fall through to W3C Wake Lock when Tizen API rejects
      }
    }

    if (wakeLockApi && typeof wakeLockApi.request === 'function') {
      try {
        sentinel = await wakeLockApi.request('screen');
        active = true;
        sentinel.addEventListener?.('release', () => { active = false; });
        eventBus?.emit('platform:wakelock-acquired', { backend: 'w3c-wakelock' });
        return true;
      } catch {
        active = false;
        return false;
      }
    }

    return false;
  }

  async function release(): Promise<void> {
    desired = false;
    active = false;

    if (tizenAppCommon && typeof tizenAppCommon.setScreenSaver === 'function') {
      try { tizenAppCommon.setScreenSaver(TIZEN_SCREENSAVER_ON); } catch { /* ignore */ }
    }

    if (sentinel) {
      const ref = sentinel;
      sentinel = null;
      try { await ref.release(); } catch { /* ignore */ }
    }

    eventBus?.emit('platform:wakelock-released', {});
  }

  async function destroy(): Promise<void> {
    if (listening && doc?.removeEventListener) {
      doc.removeEventListener('visibilitychange', onVisibilityChange);
      listening = false;
    }
    await release();
  }

  return Object.freeze({ isActive: () => active, acquire, release, destroy });
}
