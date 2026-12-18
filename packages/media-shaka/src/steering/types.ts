import type { EventBus } from '@openwebclient/core/types';

/** Parsed HLS `#EXT-X-CONTENT-STEERING` or DASH `<ContentSteering>` directive. */
export interface ContentSteeringDirective {
  readonly serverUri: string;
  readonly defaultPathwayId: string | null;
  readonly queryBeforeStart: boolean;
}

/** Parsed CTA-5006 Common Media Server Data (`CMSD-Static` / `CMSD-Dynamic`) telemetry hints. */
export interface CmsdServerHints {
  readonly encodedBitrateKbps?: number;
  readonly estimatedThroughputKbps?: number;
  readonly maxSuggestedBitrateKbps?: number;
  readonly responseDelayMs?: number;
  readonly rttMs?: number;
  readonly cacheHit?: boolean;
}

/** Single CDN pathway endpoint registered with the Multi-CDN steering engine. */
export interface CdnPathwayConfig {
  readonly id: string;
  readonly baseUrl: string;
  readonly priority?: number;
}

/** Rolling per-CDN health metrics tracked in real time for failover scoring. */
export interface CdnPathwayHealth {
  readonly id: string;
  readonly baseUrl: string;
  readonly requests: number;
  readonly errors: number;
  readonly errorRate: number;
  readonly avgTtfbMs: number;
  readonly ewmaThroughputKbps: number;
  readonly stallCount: number;
  readonly healthScore: number;
  readonly penalizedUntilMs: number;
}

/** Response payload matching HLS/DASH Content Steering Server JSON (`VERSION: 1`). */
export interface SteeringManifestResponse {
  readonly VERSION: number;
  readonly TTL?: number;
  readonly 'RELOAD-URI'?: string;
  readonly 'PATHWAY-PRIORITY': readonly string[];
}

/** Configuration contract for `createMultiCdnSteeringEngine`. */
export interface MultiCdnSteeringOptions {
  readonly pathways: readonly CdnPathwayConfig[];
  readonly steeringServerUrl?: string | null;
  readonly cooldownMs?: number;
  readonly errorThresholdRate?: number;
  readonly consecutiveErrorFailover?: number;
  readonly fetchImpl?: (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;
  readonly eventBus?: EventBus | null;
  readonly now?: () => number;
}

/** Multi-CDN real-time traffic steering & mid-stream failover engine. */
export interface MultiCdnSteeringEngine {
  getActivePathway(): CdnPathwayConfig;
  resolveSegmentUrl(relativePath: string): string;
  recordSegmentSample(sample: {
    pathwayId: string;
    ok: boolean;
    status?: number;
    ttfbMs?: number;
    bytes?: number;
    durationMs?: number;
    cmsdDynamicHeader?: string | null;
  }): { switched: boolean; activePathwayId: string; reason: string | null };
  recordStall(pathwayId: string): { switched: boolean; activePathwayId: string };
  refreshSteeringManifest(urlOverride?: string): Promise<boolean>;
  getHealthSnapshot(): readonly CdnPathwayHealth[];
}
