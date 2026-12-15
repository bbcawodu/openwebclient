/** Cached scroll coordinates, focused element ID, and rail cursor indices for a route. */
export interface SavedPageState {
  routeKey: string;
  scrollTop: number;
  scrollLeft: number;
  focusedId: string | null;
  railIndices: Record<string, number>;
  savedAt: number;
}

/** Partial scroll and focus snapshot submitted to `PageStateSaver.save`. */
export interface PageStateInput {
  scrollTop?: number;
  scrollLeft?: number;
  focusedId?: string | null;
  railIndices?: Record<string, number>;
}

/** Bounded LRU cache persisting and restoring per-route scroll and spatial focus state. */
export interface PageStateSaver {
  save(routeKey: string, snapshot: PageStateInput): SavedPageState;
  restore(routeKey: string): SavedPageState | null;
  remove(routeKey: string): boolean;
  clear(): void;
  size(): number;
  applyToContainer(
    routeKey: string,
    container: {
      scrollTop?: number;
      scrollLeft?: number;
      querySelector?(selector: string): { focus?(): void } | null;
    } | null,
  ): SavedPageState | null;
}

/**
 * Bounded LRU state saver for per-route scroll offsets, active rail indices,
 * and spatial focus restoration when navigating Back across TV/console views.
 */
export function createPageStateSaver(
  options: { maxEntries?: number; now?: () => number } = {},
): PageStateSaver {
  const maxEntries = Math.max(1, options.maxEntries ?? 32);
  const now = options.now ?? (() => Date.now());
  const cache = new Map<string, SavedPageState>();

  function save(routeKey: string, snapshot: PageStateInput): SavedPageState {
    const key = String(routeKey || '/');
    if (cache.has(key)) cache.delete(key);

    const record: SavedPageState = {
      routeKey: key,
      scrollTop: Number.isFinite(snapshot.scrollTop) ? Math.max(0, Number(snapshot.scrollTop)) : 0,
      scrollLeft: Number.isFinite(snapshot.scrollLeft) ? Math.max(0, Number(snapshot.scrollLeft)) : 0,
      focusedId: snapshot.focusedId ? String(snapshot.focusedId) : null,
      railIndices: snapshot.railIndices ? { ...snapshot.railIndices } : {},
      savedAt: now(),
    };
    cache.set(key, record);

    while (cache.size > maxEntries) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey !== undefined) cache.delete(oldestKey);
    }
    return { ...record, railIndices: { ...record.railIndices } };
  }

  function restore(routeKey: string): SavedPageState | null {
    const key = String(routeKey || '/');
    const found = cache.get(key);
    if (!found) return null;
    // Refresh LRU order on read.
    cache.delete(key);
    cache.set(key, found);
    return { ...found, railIndices: { ...found.railIndices } };
  }

  function applyToContainer(
    routeKey: string,
    container: {
      scrollTop?: number;
      scrollLeft?: number;
      querySelector?(selector: string): { focus?(): void } | null;
    } | null,
  ): SavedPageState | null {
    const saved = restore(routeKey);
    if (!saved || !container) return saved;

    container.scrollTop = saved.scrollTop;
    container.scrollLeft = saved.scrollLeft;

    if (saved.focusedId && typeof container.querySelector === 'function') {
      const safeId = saved.focusedId.replace(/["\\]/g, '\\$&');
      const target =
        container.querySelector(`#${safeId}`) ??
        container.querySelector(`[data-focus-id="${safeId}"]`);
      target?.focus?.();
    }

    return saved;
  }

  return Object.freeze({
    save,
    restore,
    remove: (routeKey: string) => cache.delete(String(routeKey || '/')),
    clear: () => {
      cache.clear();
    },
    size: () => cache.size,
    applyToContainer,
  });
}
