import type { EventBus } from '@openwebclient/core/types';

/** Structural DOM document subset used by `createAppLifecycleGuard`. */
export interface LifecycleDocumentLike {
  hidden?: boolean;
  visibilityState?: string;
  addEventListener?(type: string, fn: () => void): void;
  removeEventListener?(type: string, fn: () => void): void;
}

/** Structural DOM window subset used by `createAppLifecycleGuard`. */
export interface LifecycleWindowLike {
  addEventListener?(type: string, fn: () => void): void;
  removeEventListener?(type: string, fn: () => void): void;
}

/** Configuration contract for `createAppLifecycleGuard`. */
export interface CreateAppLifecycleGuardOptions {
  eventBus?: EventBus | null;
  documentTarget?: LifecycleDocumentLike | null;
  windowTarget?: LifecycleWindowLike | null;
  onSuspend?: (reason: 'visibility-hidden' | 'pagehide') => void;
  onResume?: (reason: 'visibility-visible' | 'window-focus') => void;
}

/** Unified Smart TV / browser suspend-and-resume lifecycle controller. */
export interface AppLifecycleGuard {
  isSuspended(): boolean;
  start(): () => void;
  stop(): void;
}

/**
 * Coordinates Smart TV / browser background suspend and foreground resume across
 * `visibilitychange`, `webkitvisibilitychange`, `pagehide`, and `window.focus` events.
 */
export function createAppLifecycleGuard(
  options: CreateAppLifecycleGuardOptions = {},
): AppLifecycleGuard {
  const { eventBus = null, onSuspend, onResume } = options;
  const doc: LifecycleDocumentLike | null =
    options.documentTarget !== undefined
      ? options.documentTarget
      : (typeof document !== 'undefined' ? document : null);
  const win: LifecycleWindowLike | null =
    options.windowTarget !== undefined
      ? options.windowTarget
      : (typeof window !== 'undefined' ? window : null);

  let suspended = Boolean(doc?.hidden || doc?.visibilityState === 'hidden');
  let cleanup: (() => void) | null = null;

  function triggerSuspend(reason: 'visibility-hidden' | 'pagehide'): void {
    if (suspended) return;
    suspended = true;
    eventBus?.emit('platform:suspend', { reason });
    onSuspend?.(reason);
  }

  function triggerResume(reason: 'visibility-visible' | 'window-focus'): void {
    if (!suspended) return;
    suspended = false;
    eventBus?.emit('platform:resume', { reason });
    onResume?.(reason);
  }

  function stop(): void {
    if (!cleanup) return;
    cleanup();
    cleanup = null;
  }

  function start(): () => void {
    stop();

    const onVisibility = (): void => {
      const hidden = Boolean(doc?.hidden || doc?.visibilityState === 'hidden');
      if (hidden) triggerSuspend('visibility-hidden');
      else triggerResume('visibility-visible');
    };
    const onPageHide = (): void => triggerSuspend('pagehide');
    const onWindowFocus = (): void => {
      if (!doc?.hidden && doc?.visibilityState !== 'hidden') triggerResume('window-focus');
    };

    doc?.addEventListener?.('visibilitychange', onVisibility);
    doc?.addEventListener?.('webkitvisibilitychange', onVisibility);
    win?.addEventListener?.('pagehide', onPageHide);
    win?.addEventListener?.('focus', onWindowFocus);

    cleanup = () => {
      doc?.removeEventListener?.('visibilitychange', onVisibility);
      doc?.removeEventListener?.('webkitvisibilitychange', onVisibility);
      win?.removeEventListener?.('pagehide', onPageHide);
      win?.removeEventListener?.('focus', onWindowFocus);
    };

    return stop;
  }

  return Object.freeze({
    isSuspended: () => suspended,
    start,
    stop,
  });
}
