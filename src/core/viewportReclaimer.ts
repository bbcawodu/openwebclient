/** Callbacks invoked when an observed element enters or leaves the active viewport band. */
export interface ViewportReclaimHandlers {
  onEnter: () => void;
  onLeave: () => void;
  /** Return `true` to block reclamation (e.g. while D-pad/keyboard focus is inside the element). */
  isPinned?: () => boolean;
}

/** Minimal observer interface enabling deterministic unit tests and browser `IntersectionObserver` DI. */
export interface ViewportObserverLike {
  observe(target: Element): void;
  unobserve(target: Element): void;
  disconnect(): void;
}

/** Configuration for `createViewportReclaimer` hysteresis margin and eviction delay. */
export interface ViewportReclaimerOptions {
  /** Hysteresis band around the viewport preventing thrashing on micro-scrolls (default `'320px 0px'`). */
  rootMargin?: string;
  /** Delay before evicting an off-screen element so fast scroll reversals cancel cleanly (default `1200`). */
  reclaimDelayMs?: number;
  observerFactory?: (
    callback: IntersectionObserverCallback,
    options: IntersectionObserverInit,
  ) => ViewportObserverLike;
}

/** Live diagnostic counters exposed for telemetry and developer tooling. */
export interface ViewportReclaimerStats {
  readonly observedCount: number;
  readonly activeCount: number;
  readonly reclaimedCount: number;
  readonly totalReclamations: number;
  readonly totalRestorations: number;
}

/** Shared viewport coordinator that dehydrates off-screen heavy UI elements without CLS or focus loss. */
export interface ViewportReclaimer {
  observe(target: Element, handlers: ViewportReclaimHandlers): () => void;
  unobserve(target: Element): void;
  getStats(): ViewportReclaimerStats;
  destroy(): void;
}

interface ObservedEntry {
  handlers: ViewportReclaimHandlers;
  state: 'pending' | 'active' | 'reclaimed';
  pendingTimer: ReturnType<typeof setTimeout> | null;
}

/**
 * Coordinates a single shared `IntersectionObserver` across many media cards or catalog rails
 * so off-screen DOM trees and GPU image textures are released safely on constrained devices.
 */
export function createViewportReclaimer(options: ViewportReclaimerOptions = {}): ViewportReclaimer {
  const rootMargin = options.rootMargin ?? '320px 0px';
  const reclaimDelayMs = Math.max(0, options.reclaimDelayMs ?? 1200);
  const entries = new Map<Element, ObservedEntry>();

  let totalReclamations = 0;
  let totalRestorations = 0;
  let observer: ViewportObserverLike | null = null;

  function cancelPending(entry: ObservedEntry): void {
    if (entry.pendingTimer !== null) {
      clearTimeout(entry.pendingTimer);
      entry.pendingTimer = null;
    }
  }

  function evictEntry(target: Element, entry: ObservedEntry): void {
    entry.pendingTimer = null;
    if (!entries.has(target) || entry.state === 'reclaimed') return;
    if (entry.handlers.isPinned?.()) return;

    entry.state = 'reclaimed';
    totalReclamations += 1;
    entry.handlers.onLeave();
  }

  function handleIntersections(records: ReadonlyArray<IntersectionObserverEntry>): void {
    for (const record of records) {
      let target = record.target;
      let entry = target ? entries.get(target) : undefined;
      if (!entry && entries.size === 1) {
        const first = entries.entries().next().value;
        if (first) {
          target = first[0];
          entry = first[1];
        }
      }
      if (!entry || !target) continue;

      if (record.isIntersecting) {
        cancelPending(entry);
        if (entry.state !== 'active') {
          const wasReclaimed = entry.state === 'reclaimed';
          entry.state = 'active';
          if (wasReclaimed) totalRestorations += 1;
          entry.handlers.onEnter();
        }
        continue;
      }

      if (entry.state === 'reclaimed' || entry.pendingTimer !== null) continue;
      if (reclaimDelayMs === 0) {
        evictEntry(target, entry);
      } else {
        entry.pendingTimer = setTimeout(() => evictEntry(target, entry), reclaimDelayMs);
      }
    }
  }

  function ensureObserver(): ViewportObserverLike | null {
    if (observer) return observer;
    if (options.observerFactory) {
      observer = options.observerFactory(handleIntersections, { rootMargin });
      return observer;
    }

    if (typeof IntersectionObserver === 'undefined') return null;
    observer = new IntersectionObserver(handleIntersections, { rootMargin });
    return observer;
  }

  function unobserve(target: Element): void {
    const entry = entries.get(target);
    if (!entry) return;

    cancelPending(entry);
    entries.delete(target);
    observer?.unobserve?.(target);
    if (entries.size === 0 && observer) {
      observer.disconnect();
      observer = null;
    }
  }

  function observe(target: Element, handlers: ViewportReclaimHandlers): () => void {
    unobserve(target);
    const activeObserver = ensureObserver();
    const entry: ObservedEntry = {
      handlers,
      state: activeObserver ? 'pending' : 'active',
      pendingTimer: null,
    };
    entries.set(target, entry);

    if (!activeObserver) {
      handlers.onEnter();
      return () => unobserve(target);
    }

    activeObserver.observe(target);
    return () => unobserve(target);
  }

  function getStats(): ViewportReclaimerStats {
    let activeCount = 0;
    let reclaimedCount = 0;
    for (const entry of entries.values()) {
      if (entry.state === 'reclaimed') reclaimedCount += 1;
      else activeCount += 1;
    }

    return Object.freeze({
      observedCount: entries.size,
      activeCount,
      reclaimedCount,
      totalReclamations,
      totalRestorations,
    });
  }

  function destroy(): void {
    for (const entry of entries.values()) cancelPending(entry);
    entries.clear();
    observer?.disconnect();
    observer = null;
  }

  return Object.freeze({ observe, unobserve, getStats, destroy });
}

let sharedReclaimer: ViewportReclaimer | null = null;

/** Returns the lazily initialized page-wide `ViewportReclaimer` singleton. */
export function getDefaultViewportReclaimer(): ViewportReclaimer {
  if (!sharedReclaimer) {
    sharedReclaimer = createViewportReclaimer();
  }
  return sharedReclaimer;
}

/** Tears down and resets the shared reclaimer (primarily for deterministic test isolation). */
export function resetDefaultViewportReclaimer(): void {
  sharedReclaimer?.destroy();
  sharedReclaimer = null;
}
