/** Synchronous Web Storage subset (`localStorage`/`sessionStorage`) injected for persistence or tests. */
export interface StorageBackendLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface StoredEnvelope<T> {
  v: number;
  expiresAt: number | null;
  data: T;
}

/** Namespaced, schema-versioned, TTL-aware key-value persistence helper. */
export interface PersistedStorage {
  get<T>(key: string, fallback: T): T;
  set<T>(key: string, value: T, opts?: { ttlMs?: number }): boolean;
  remove(key: string): void;
  hydrateSlice<T extends Record<string, unknown>>(key: string, defaults: T): T;
}

/**
 * Quota-safe, schema-versioned `localStorage` / `sessionStorage` persistence wrapper
 * with TTL expiration and graceful in-memory fallback for restricted TV/private WebViews.
 */
export function createPersistedStorage(options: {
  namespace?: string;
  schemaVersion?: number;
  backend?: StorageBackendLike | null;
  now?: () => number;
} = {}): PersistedStorage {
  const {
    namespace = 'openclient',
    schemaVersion = 1,
    now = () => Date.now(),
  } = options;

  const fallbackMap = new Map<string, string>();
  const memoryBackend: StorageBackendLike = {
    getItem: (k) => fallbackMap.get(k) ?? null,
    setItem: (k, v) => { fallbackMap.set(k, v); },
    removeItem: (k) => { fallbackMap.delete(k); },
  };

  function resolveSafeStorageBackend(): StorageBackendLike {
    if (options.backend) return options.backend;

    try {
      if (typeof localStorage === 'undefined') return memoryBackend;
      const probeKey = `${namespace}:__probe__`;
      localStorage.setItem(probeKey, '1');
      localStorage.removeItem(probeKey);
      return localStorage;
    } catch {
      return memoryBackend;
    }
  }

  const backend: StorageBackendLike = resolveSafeStorageBackend();

  const qualify = (key: string): string => `${namespace}:${key}`;

  function get<T>(key: string, fallback: T): T {
    try {
      const raw = backend.getItem(qualify(key));
      if (!raw) return fallback;

      const parsed = JSON.parse(raw) as StoredEnvelope<T>;
      if (!parsed || parsed.v !== schemaVersion) {
        backend.removeItem(qualify(key));
        return fallback;
      }

      if (parsed.expiresAt !== null && now() > parsed.expiresAt) {
        backend.removeItem(qualify(key));
        return fallback;
      }

      return parsed.data;
    } catch {
      return fallback;
    }
  }

  function set<T>(key: string, value: T, opts: { ttlMs?: number } = {}): boolean {
    try {
      const envelope: StoredEnvelope<T> = {
        v: schemaVersion,
        expiresAt: typeof opts.ttlMs === 'number' && opts.ttlMs > 0 ? now() + opts.ttlMs : null,
        data: value,
      };
      backend.setItem(qualify(key), JSON.stringify(envelope));
      return true;
    } catch {
      return false;
    }
  }

  function remove(key: string): void {
    try {
      backend.removeItem(qualify(key));
    } catch {
      // Ignore storage access errors in locked-down browsers
    }
  }

  function hydrateSlice<T extends Record<string, unknown>>(key: string, defaults: T): T {
    const stored = get<Partial<T> | null>(key, null);
    if (!stored || typeof stored !== 'object') return { ...defaults };
    return { ...defaults, ...stored };
  }

  return Object.freeze({ get, set, remove, hydrateSlice });
}
