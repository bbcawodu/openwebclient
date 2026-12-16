import type { EventBus } from './types.ts';

/** Minimal window event-target subset inspected by `createNetworkMonitor`. */
export interface NetworkMonitorWindowLike {
  addEventListener?(type: string, listener: () => void): void;
  removeEventListener?(type: string, listener: () => void): void;
}

/** Dependency-injected window, navigator, and EventBus hooks for `createNetworkMonitor`. */
export interface CreateNetworkMonitorOptions {
  eventBus?: EventBus | null;
  windowRef?: NetworkMonitorWindowLike | null;
  navigatorRef?: { onLine?: boolean } | null;
}

/** Connectivity tracker exposing online status, manual overrides, and listener teardown. */
export interface NetworkMonitor {
  isOnline(): boolean;
  setOnline(nextOnline: boolean): boolean;
  destroy(): void;
}

/**
 * Connectivity state monitor tracking browser/TV online/offline transitions
 * and emitting normalized `network:online` / `network:offline` EventBus signals.
 */
export function createNetworkMonitor({
  eventBus = null,
  windowRef = typeof window !== 'undefined' ? window : null,
  navigatorRef = typeof navigator !== 'undefined' ? navigator : null,
}: CreateNetworkMonitorOptions = {}): NetworkMonitor {
  let online = navigatorRef?.onLine !== false;

  function setOnline(nextOnline: boolean): boolean {
    const normalized = Boolean(nextOnline);
    if (normalized === online) return online;
    online = normalized;
    if (eventBus) {
      eventBus.emit(online ? 'network:online' : 'network:offline', {
        online,
        timestamp: Date.now(),
      });
    }
    return online;
  }

  const handleOnline = (): void => {
    setOnline(true);
  };
  const handleOffline = (): void => {
    setOnline(false);
  };

  windowRef?.addEventListener?.('online', handleOnline);
  windowRef?.addEventListener?.('offline', handleOffline);

  function destroy(): void {
    windowRef?.removeEventListener?.('online', handleOnline);
    windowRef?.removeEventListener?.('offline', handleOffline);
  }

  return Object.freeze({
    isOnline: () => online,
    setOnline,
    destroy,
  });
}
