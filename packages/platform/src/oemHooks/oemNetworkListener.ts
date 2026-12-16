import type { EventBus } from '@openwebclient/core/types';

/** Structural subset of Samsung Tizen `webapis.network` gateway connectivity listener API. */
export interface SamsungNetworkApiLike {
  isConnectedToGateway?(): boolean;
  addNetworkStateChangeListener?(cb: (state: number) => void): number;
  removeNetworkStateChangeListener?(listenerId: number): void;
}

/** Normalized online/offline monitor backed by Samsung WebAPIs or browser navigator events. */
export interface OemNetworkListener {
  readonly source: 'samsung-webapis' | 'browser-navigator';
  isOnline(): boolean;
  start(): () => void;
  stop(): void;
}

/**
 * Unified OS-native network listener bridging Samsung `webapis.network`
 * (state codes: 4 = connected, 5 = disconnected) and standard browser online/offline events.
 */
export function createOemNetworkListener(options: {
  samsungNetworkApi?: SamsungNetworkApiLike | null;
  eventBus?: EventBus | null;
  onChange?: (online: boolean) => void;
  runtimeGlobal?: {
    navigator?: { onLine?: boolean };
    addEventListener?(type: string, fn: () => void): void;
    removeEventListener?(type: string, fn: () => void): void;
  } | null;
} = {}): OemNetworkListener {
  const { samsungNetworkApi = null, eventBus = null, onChange, runtimeGlobal } = options;
  const useSamsung = Boolean(samsungNetworkApi?.addNetworkStateChangeListener);
  const win = runtimeGlobal ?? (typeof window !== 'undefined' ? (window as unknown as NonNullable<typeof runtimeGlobal>) : null);

  let online = useSamsung
    ? Boolean(samsungNetworkApi?.isConnectedToGateway?.() ?? true)
    : win?.navigator?.onLine !== false;
  let samsungListenerId: number | null = null;
  let stopFn: (() => void) | null = null;

  function emitState(next: boolean): void {
    if (next === online) return;
    online = next;
    eventBus?.emit(online ? 'network:online' : 'network:offline', {
      online,
      source: useSamsung ? 'samsung-webapis' : 'browser-navigator',
    });
    onChange?.(online);
  }

  function stop(): void {
    if (stopFn) {
      stopFn();
      stopFn = null;
    }
  }

  function start(): () => void {
    stop();
    if (useSamsung && samsungNetworkApi?.addNetworkStateChangeListener) {
      samsungListenerId = samsungNetworkApi.addNetworkStateChangeListener((stateCode) => {
        // Samsung WebAPI: GATEWAY_CONNECTED = 4 / LAN_CABLE_ATTACHED = 1 -> online; DISCONNECTED = 2/5 -> offline
        emitState(stateCode === 1 || stateCode === 4);
      });
      stopFn = () => {
        if (samsungListenerId !== null) {
          samsungNetworkApi.removeNetworkStateChangeListener?.(samsungListenerId);
          samsungListenerId = null;
        }
      };
      return stop;
    }

    const onOnline = (): void => emitState(true);
    const onOffline = (): void => emitState(false);
    win?.addEventListener?.('online', onOnline);
    win?.addEventListener?.('offline', onOffline);
    stopFn = () => {
      win?.removeEventListener?.('online', onOnline);
      win?.removeEventListener?.('offline', onOffline);
    };
    return stop;
  }

  return Object.freeze({
    source: useSamsung ? 'samsung-webapis' : 'browser-navigator',
    isOnline: () => online,
    start,
    stop,
  });
}
