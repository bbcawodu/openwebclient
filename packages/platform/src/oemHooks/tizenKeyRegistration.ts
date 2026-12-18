/** Default Samsung Tizen hardware playback keys that must be registered to reach `keydown`. */
export const DEFAULT_TIZEN_MEDIA_KEYS: readonly string[] = Object.freeze([
  'MediaPlay',
  'MediaPause',
  'MediaPlayPause',
  'MediaStop',
  'MediaRewind',
  'MediaFastForward',
]);

/** Structural subset of Samsung `tizen.tvinputdevice` key registration API. */
export interface TizenTvInputDeviceLike {
  registerKeyBatch?(keys: readonly string[], onSuccess?: () => void, onError?: (err: unknown) => void): void;
  unregisterKeyBatch?(keys: readonly string[], onSuccess?: () => void, onError?: (err: unknown) => void): void;
  registerKey?(keyName: string): void;
  unregisterKey?(keyName: string): void;
}

/** Handle returned by `registerTizenMediaKeys` exposing registered keys and idempotent teardown. */
export interface TizenMediaKeyRegistration {
  readonly registeredKeys: readonly string[];
  readonly usedBatchApi: boolean;
  unregister(): void;
}

/**
 * Registers Samsung Tizen remote playback keys (`MediaPlay`, `MediaPause`, `MediaStop`, etc.)
 * via `tizen.tvinputdevice.registerKeyBatch` (or per-key `registerKey` on legacy Tizen 2.4/3.0).
 */
export function registerTizenMediaKeys(options: {
  tvInputDevice?: TizenTvInputDeviceLike | null;
  keys?: readonly string[];
} = {}): TizenMediaKeyRegistration {
  const keys = options.keys && options.keys.length > 0 ? [...options.keys] : [...DEFAULT_TIZEN_MEDIA_KEYS];
  const globalTizen = (globalThis as { tizen?: { tvinputdevice?: TizenTvInputDeviceLike } }).tizen;
  const api = options.tvInputDevice !== undefined ? options.tvInputDevice : (globalTizen?.tvinputdevice ?? null);

  if (!api) {
    return Object.freeze({ registeredKeys: Object.freeze([]), usedBatchApi: false, unregister: () => {} });
  }

  let unregistered = false;
  let usedBatchApi = false;
  const registered: string[] = [];

  if (typeof api.registerKeyBatch === 'function') {
    try {
      api.registerKeyBatch(keys);
      usedBatchApi = true;
      registered.push(...keys);
    } catch {
      // Fall back to individual key registration below when batch throws on legacy firmware.
    }
  }

  if (!usedBatchApi && typeof api.registerKey === 'function') {
    for (const key of keys) {
      try {
        api.registerKey(key);
        registered.push(key);
      } catch {
        // Ignore unsupported firmware keys while registering remaining valid playback keys.
      }
    }
  }

  return Object.freeze({
    registeredKeys: Object.freeze(registered),
    usedBatchApi,
    unregister() {
      if (unregistered || registered.length === 0) return;
      unregistered = true;

      if (usedBatchApi && typeof api.unregisterKeyBatch === 'function') {
        try { api.unregisterKeyBatch(registered); return; } catch { /* fall through */ }
      }
      if (typeof api.unregisterKey === 'function') {
        for (const key of registered) {
          try { api.unregisterKey(key); } catch { /* ignore firmware cleanup errors */ }
        }
      }
    },
  });
}
