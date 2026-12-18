import type { ConsentManager } from './consentManager.ts';

/** Categories accepted by the Option B `/v1/ops/signals` backend endpoint. */
export type ClientOpsSignalKind =
  | 'web_vital'
  | 'playback_qoe'
  | 'route_view'
  | 'runtime_error'
  | 'memory_snapshot'
  | 'custom';

/** Single ad-blocker-proof operational signal emitted by a client app. */
export interface ClientOpsSignal {
  readonly kind: ClientOpsSignalKind;
  readonly name: string;
  readonly timestamp: number;
  readonly value?: number;
  readonly route?: string;
  readonly targetId?: string;
  readonly sessionId?: string;
  readonly attrs?: Readonly<Record<string, unknown>>;
}

/** Memory residency metrics attached to `memory_snapshot` signals. */
export interface ClientMemoryMetrics {
  readonly mountedComponents: number;
  readonly reclaimedRegions: number;
  readonly jsHeapUsedMb?: number | null;
}

/** Diagnostic snapshot exposed for Developer Telemetry drawers and tests. */
export interface OpsSignalsClientSnapshot {
  readonly sessionId: string;
  readonly sampledIn: boolean;
  readonly queuedCount: number;
  readonly sentCount: number;
  readonly droppedCount: number;
  readonly recentEvents: ReadonlyArray<ClientOpsSignal>;
}

/** Configuration for `createOpsSignalsClient` (zero-dependency, memory-bounded, ad-blocker-proof). */
export interface CreateOpsSignalsClientOptions {
  /** Neutral ingest endpoint (e.g. `https://api.example.com/v1/ops/signals`). Omit for local-only mode. */
  endpointUrl?: string | null;
  app?: string;
  targetId?: string;
  sessionId?: string;
  sampleRate?: number;
  maxQueueSize?: number;
  batchSize?: number;
  flushIntervalMs?: number;
  consentManager?: ConsentManager | null;
  sendBeaconImpl?: (url: string, data: string) => boolean;
  fetchImpl?: (url: string, init: RequestInit) => Promise<unknown>;
  attachBrowserListeners?: boolean;
}

/** Client-side operational signals collector with bounded ring buffer and deterministic teardown. */
export interface OpsSignalsClient {
  record(kind: ClientOpsSignalKind, name: string, detail?: Omit<ClientOpsSignal, 'kind' | 'name' | 'timestamp'>): void;
  recordRouteView(route: string): void;
  recordWebVital(name: string, value: number, route?: string): void;
  recordPlaybackQoe(name: string, value: number, attrs?: Record<string, unknown>): void;
  recordError(error: unknown, route?: string): void;
  recordMemorySnapshot(metrics: ClientMemoryMetrics): void;
  flush(preferBeacon?: boolean): Promise<number>;
  getSnapshot(): OpsSignalsClientSnapshot;
  destroy(): void;
}

function readJsHeapUsedMb(): number | null {
  const perf = typeof performance !== 'undefined'
    ? (performance as Performance & { memory?: { usedJSHeapSize?: number } })
    : null;
  const bytes = perf?.memory?.usedJSHeapSize;
  return typeof bytes === 'number' && Number.isFinite(bytes) ? Math.round((bytes / 1_048_576) * 10) / 10 : null;
}

function computeSessionSampled(sessionId: string, sampleRate: number): boolean {
  if (sampleRate >= 1) return true;
  if (sampleRate <= 0) return false;
  let hash = 0;
  for (let i = 0; i < sessionId.length; i += 1) {
    hash = (hash * 31 + sessionId.charCodeAt(i)) >>> 0;
  }
  return (hash % 1000) / 1000 < sampleRate;
}

/**
 * Creates a lightweight, zero-dependency, ad-blocker-proof telemetry client targeting
 * neutral `POST /v1/ops/signals` with a bounded ring buffer and clean `destroy()` teardown.
 */
export function createOpsSignalsClient(options: CreateOpsSignalsClientOptions = {}): OpsSignalsClient {
  const app = options.app ?? 'openclient-spa';
  const targetId = options.targetId ?? 'desktop-web';
  const sessionId = options.sessionId ?? `ops-${Date.now().toString(36)}`;
  const endpointUrl = options.endpointUrl?.trim() || null;

  const maxQueueSize = Math.max(5, options.maxQueueSize ?? 50);
  const batchSize = Math.max(1, Math.min(maxQueueSize, options.batchSize ?? 15));
  const sampledIn = computeSessionSampled(sessionId, options.sampleRate ?? 1);

  const queue: ClientOpsSignal[] = [];
  const recent: ClientOpsSignal[] = [];
  const cleanups: Array<() => void> = [];
  let sentCount = 0;
  let droppedCount = 0;
  let destroyed = false;

  function canEmit(kind: ClientOpsSignalKind): boolean {
    if (destroyed || !sampledIn) return false;
    if (kind === 'runtime_error') return true;
    return options.consentManager ? options.consentManager.canTrack('analytics') : true;
  }

  async function flush(preferBeacon = false): Promise<number> {
    if (queue.length === 0 || !endpointUrl) return 0;

    const batch = queue.splice(0, batchSize);
    const body = JSON.stringify({ app, targetId, sessionId, events: batch });

    try {
      const beacon = options.sendBeaconImpl ?? (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function'
        ? (u: string, d: string) => navigator.sendBeacon(u, new Blob([d], { type: 'text/plain;charset=UTF-8' }))
        : null);

      if (preferBeacon && beacon && beacon(endpointUrl, body)) {
        sentCount += batch.length;
        return batch.length;
      }

      const fetchFn = options.fetchImpl ?? (typeof fetch === 'function' ? fetch : null);
      if (fetchFn) {
        await fetchFn(endpointUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true });
        sentCount += batch.length;
        return batch.length;
      }
    } catch {
      droppedCount += batch.length;
    }
    return 0;
  }

  function record(
    kind: ClientOpsSignalKind,
    name: string,
    detail: Omit<ClientOpsSignal, 'kind' | 'name' | 'timestamp'> = {},
  ): void {
    if (!canEmit(kind)) return;

    const entry: ClientOpsSignal = Object.freeze({
      kind,
      name: String(name || kind).slice(0, 120),
      timestamp: Date.now(),
      targetId: detail.targetId ?? targetId,
      sessionId: detail.sessionId ?? sessionId,
      value: detail.value,
      route: detail.route,
      attrs: detail.attrs,
    });

    if (queue.length >= maxQueueSize) {
      queue.shift();
      droppedCount += 1;
    }
    queue.push(entry);

    if (recent.length >= 20) recent.shift();
    recent.push(entry);

    if (endpointUrl && queue.length >= batchSize) {
      void flush(false);
    }
  }

  const intervalMs = options.flushIntervalMs ?? (endpointUrl ? 15_000 : 0);
  if (intervalMs > 0 && endpointUrl) {
    const id = setInterval(() => void flush(false), intervalMs);
    if (typeof id === 'object' && id !== null && 'unref' in id && typeof id.unref === 'function') {
      id.unref();
    }
    cleanups.push(() => clearInterval(id));
  }

  if (options.attachBrowserListeners !== false && typeof window !== 'undefined') {
    const onPageHide = (): void => void flush(true);
    const onVisibility = (): void => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') void flush(true);
    };
    const onError = (ev: ErrorEvent): void => record('runtime_error', ev.message || 'window_error');
    const onRejection = (ev: PromiseRejectionEvent): void => {
      const msg = ev.reason instanceof Error ? ev.reason.message : String(ev.reason ?? 'unhandled_rejection');
      record('runtime_error', msg);
    };

    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);

    cleanups.push(() => {
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
    });
  }

  return Object.freeze({
    record,
    recordRouteView: (route: string) => record('route_view', 'navigate', { route }),
    recordWebVital: (name: string, value: number, route?: string) => record('web_vital', name, { value, route }),
    recordPlaybackQoe: (name: string, value: number, attrs?: Record<string, unknown>) =>
      record('playback_qoe', name, { value, attrs }),
    recordError: (error: unknown, route?: string) =>
      record('runtime_error', error instanceof Error ? error.message : String(error ?? 'error'), { route }),
    recordMemorySnapshot: (metrics: ClientMemoryMetrics) =>
      record('memory_snapshot', 'residency', {
        attrs: {
          mountedComponents: metrics.mountedComponents,
          reclaimedRegions: metrics.reclaimedRegions,
          jsHeapUsedMb: metrics.jsHeapUsedMb !== undefined ? metrics.jsHeapUsedMb : readJsHeapUsedMb(),
        },
      }),
    flush,
    getSnapshot: () => Object.freeze({ sessionId, sampledIn, queuedCount: queue.length, sentCount, droppedCount, recentEvents: recent.slice() }),
    destroy: () => {
      if (destroyed) return;
      void flush(true);
      destroyed = true;
      while (cleanups.length > 0) cleanups.pop()?.();
      queue.length = 0;
    },
  });
}
