import type { EventBus } from '@openwebclient/core/types';
import type { HdcpVersion } from '../drm/fairPlayController.ts';

/** Single ABR stream rendition candidate compatible with Shaka `Variant` tracks. */
export interface AbrVariantTrack {
  readonly id: string | number;
  readonly bandwidthBps: number;
  readonly height: number;
  readonly width?: number;
  readonly videoCodec?: string;
}

/** Configuration contract for `createCustomAbrController` (Dual-EWMA + BOLA + HDCP/TV caps). */
export interface CustomAbrOptions {
  readonly defaultBandwidthBps?: number;
  readonly maxBitrateKbps?: number;
  readonly hdcpVersion?: HdcpVersion;
  readonly safetyFactor?: number;
  readonly minBufferSec?: number;
  readonly targetBufferSec?: number;
  readonly switchIntervalMs?: number;
  readonly fastHalfLifeSec?: number;
  readonly slowHalfLifeSec?: number;
  readonly eventBus?: EventBus | null;
  readonly now?: () => number;
}

/** Real-time ABR estimator & policy snapshot reported for QoE telemetry loops. */
export interface CustomAbrTelemetrySnapshot {
  readonly fastBandwidthBps: number;
  readonly slowBandwidthBps: number;
  readonly conservativeBandwidthBps: number;
  readonly effectiveMaxBandwidthBps: number;
  readonly effectiveMaxHeight: number;
  readonly stallPenaltyFactor: number;
  readonly switchCount: number;
  readonly activeVariantId: string | number | null;
}

/** Shaka-compatible custom ABR manager combining Dual-EWMA throughput & BOLA buffer utility. */
export interface CustomAbrController {
  setVariants(variants: readonly AbrVariantTrack[]): void;
  segmentDownloaded(deltaTimeMs: number, numBytes: number, cmsdMaxBitrateKbps?: number): void;
  recordRebufferStall(): void;
  setHdcpVersion(hdcp: HdcpVersion): void;
  getBandwidthEstimateBps(): number;
  chooseVariant(bufferLevelSec: number, force?: boolean): AbrVariantTrack | null;
  getTelemetry(): CustomAbrTelemetrySnapshot;
  reset(): void;
}
