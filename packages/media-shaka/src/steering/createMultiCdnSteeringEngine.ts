import { computeCdnPathwayScore, parseCmsdHeaders } from './cmsdAndManifestParser.ts';
import type { CdnPathwayConfig, CdnPathwayHealth, MultiCdnSteeringEngine, MultiCdnSteeringOptions, SteeringManifestResponse } from './types.ts';

interface MutablePathwayState {
  readonly cfg: CdnPathwayConfig;
  priorityRank: number;
  requests: number;
  errors: number;
  consecutiveErrors: number;
  avgTtfbMs: number;
  ewmaThroughputKbps: number;
  stallCount: number;
  penalizedUntilMs: number;
}

const DEFAULT_COOLDOWN_MS = 15_000;
const DEFAULT_ERROR_RATE_THRESHOLD = 0.25;
const DEFAULT_CONSECUTIVE_ERROR_FAILOVER = 2;
const EWMA_ALPHA = 0.35;

/** Creates a Multi-CDN real-time traffic steering engine with CMSD scoring and anti-flap failover. */
export function createMultiCdnSteeringEngine(options: MultiCdnSteeringOptions): MultiCdnSteeringEngine {
  if (!Array.isArray(options?.pathways) || options.pathways.length === 0) {
    throw new TypeError('createMultiCdnSteeringEngine requires at least one CDN pathway.');
  }

  const cooldownMs = Math.max(1000, options.cooldownMs ?? DEFAULT_COOLDOWN_MS);
  const errRateThreshold = options.errorThresholdRate ?? DEFAULT_ERROR_RATE_THRESHOLD;
  const consecutiveLimit = Math.max(1, options.consecutiveErrorFailover ?? DEFAULT_CONSECUTIVE_ERROR_FAILOVER);
  const eventBus = options.eventBus ?? null;
  const now = options.now ?? (() => Date.now());
  const fetchFn = options.fetchImpl ?? (typeof fetch === 'function' ? (u: string) => fetch(u) : null);

  const states = new Map<string, MutablePathwayState>();
  options.pathways.forEach((cfg, idx) => {
    states.set(cfg.id, {
      cfg: Object.freeze({ ...cfg, baseUrl: cfg.baseUrl.replace(/\/+$/, '') }),
      priorityRank: cfg.priority ?? idx,
      requests: 0, errors: 0, consecutiveErrors: 0, avgTtfbMs: 120,
      ewmaThroughputKbps: 8000, stallCount: 0, penalizedUntilMs: 0,
    });
  });

  let activeId = options.pathways[0]!.id;
  let lastSwitchAtMs = -cooldownMs;
  let steeringUrl = options.steeringServerUrl ?? null;

  function maybeSwitchPathway(reason: string, force = false): { switched: boolean; activePathwayId: string; reason: string | null } {
    const t = now();
    if (!force && t - lastSwitchAtMs < cooldownMs) return { switched: false, activePathwayId: activeId, reason: null };

    const sorted = [...states.values()].sort((a, b) => computeCdnPathwayScore(b, t) - computeCdnPathwayScore(a, t));
    const best = sorted[0];
    if (!best || best.cfg.id === activeId) return { switched: false, activePathwayId: activeId, reason: null };

    const previousId = activeId;
    activeId = best.cfg.id;
    lastSwitchAtMs = t;
    eventBus?.emit('cdn:pathway-switched', { from: previousId, to: activeId, reason, score: computeCdnPathwayScore(best, t) });
    return { switched: true, activePathwayId: activeId, reason };
  }

  function recordSegmentSample(sample: {
    pathwayId: string; ok: boolean; status?: number; ttfbMs?: number;
    bytes?: number; durationMs?: number; cmsdDynamicHeader?: string | null;
  }) {
    const state = states.get(sample.pathwayId);
    if (!state) return { switched: false, activePathwayId: activeId, reason: null };

    state.requests += 1;
    if (typeof sample.ttfbMs === 'number' && Number.isFinite(sample.ttfbMs)) {
      state.avgTtfbMs = state.avgTtfbMs * (1 - EWMA_ALPHA) + sample.ttfbMs * EWMA_ALPHA;
    }

    const cmsd = parseCmsdHeaders({ cmsdDynamic: sample.cmsdDynamicHeader });
    if (cmsd.estimatedThroughputKbps) {
      state.ewmaThroughputKbps = state.ewmaThroughputKbps * (1 - EWMA_ALPHA) + cmsd.estimatedThroughputKbps * EWMA_ALPHA;
    } else if (sample.ok && sample.bytes && sample.durationMs && sample.durationMs > 0) {
      const kbps = (sample.bytes * 8) / sample.durationMs;
      state.ewmaThroughputKbps = state.ewmaThroughputKbps * (1 - EWMA_ALPHA) + kbps * EWMA_ALPHA;
    }

    if (!sample.ok || (sample.status && sample.status >= 500) || sample.status === 429) {
      state.errors += 1;
      state.consecutiveErrors += 1;
      const errRate = state.errors / state.requests;
      if (state.consecutiveErrors >= consecutiveLimit || (state.requests >= 4 && errRate >= errRateThreshold)) {
        state.penalizedUntilMs = now() + cooldownMs * 2;
        return maybeSwitchPathway(`http-degradation:${sample.status ?? 'network'}`, true);
      }
      return { switched: false, activePathwayId: activeId, reason: null };
    }

    state.consecutiveErrors = 0;
    return maybeSwitchPathway('health-optimization', false);
  }

  function recordStall(pathwayId: string) {
    const state = states.get(pathwayId);
    if (!state) return { switched: false, activePathwayId: activeId };
    state.stallCount += 1;
    state.penalizedUntilMs = now() + cooldownMs;
    const res = maybeSwitchPathway('rebuffer-stall', state.stallCount >= 2);
    return { switched: res.switched, activePathwayId: res.activePathwayId };
  }

  async function refreshSteeringManifest(urlOverride?: string): Promise<boolean> {
    const targetUrl = urlOverride ?? steeringUrl;
    if (!targetUrl || !fetchFn) return false;
    const res = await fetchFn(targetUrl);
    if (!res.ok) return false;

    const data = (await res.json()) as Partial<SteeringManifestResponse>;
    if (!Array.isArray(data['PATHWAY-PRIORITY']) || data['PATHWAY-PRIORITY'].length === 0) return false;
    if (typeof data['RELOAD-URI'] === 'string') steeringUrl = data['RELOAD-URI'];

    data['PATHWAY-PRIORITY'].forEach((id, idx) => {
      const st = states.get(id);
      if (st) st.priorityRank = idx;
    });

    const preferred = data['PATHWAY-PRIORITY'].find((id) => states.has(id));
    if (preferred && preferred !== activeId) {
      const prev = activeId;
      activeId = preferred;
      lastSwitchAtMs = now();
      eventBus?.emit('cdn:pathway-switched', { from: prev, to: activeId, reason: 'steering-manifest' });
    }
    return true;
  }

  function getHealthSnapshot(): readonly CdnPathwayHealth[] {
    const t = now();
    return Object.freeze([...states.values()].map((s) => Object.freeze({
      id: s.cfg.id, baseUrl: s.cfg.baseUrl, requests: s.requests, errors: s.errors,
      errorRate: s.requests > 0 ? Number((s.errors / s.requests).toFixed(4)) : 0,
      avgTtfbMs: Math.round(s.avgTtfbMs), ewmaThroughputKbps: Math.round(s.ewmaThroughputKbps),
      stallCount: s.stallCount, healthScore: computeCdnPathwayScore(s, t), penalizedUntilMs: s.penalizedUntilMs,
    })));
  }

  return Object.freeze({
    getActivePathway: () => states.get(activeId)!.cfg,
    resolveSegmentUrl: (rel: string) => `${states.get(activeId)!.cfg.baseUrl}/${rel.replace(/^\/+/, '')}`,
    recordSegmentSample, recordStall, refreshSteeringManifest, getHealthSnapshot,
  });
}
