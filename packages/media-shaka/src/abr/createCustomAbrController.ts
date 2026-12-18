import { resolveHdcpResolutionCap, type HdcpVersion } from '../drm/fairPlayController.ts';
import type { AbrVariantTrack, CustomAbrController, CustomAbrOptions, CustomAbrTelemetrySnapshot } from './types.ts';

const DEFAULT_BANDWIDTH_BPS = 3_500_000;
const DEFAULT_SAFETY_FACTOR = 0.85;
const DEFAULT_MIN_BUFFER_SEC = 4;
const DEFAULT_TARGET_BUFFER_SEC = 20;
const DEFAULT_SWITCH_INTERVAL_MS = 4_000;

/**
 * Scale-hardened Custom ABR controller combining Dual-EWMA (fast/slow) bandwidth estimation,
 * BOLA buffer-occupancy utility scoring, stall-penalty damping, and Smart TV + HDCP caps.
 */
export function createCustomAbrController(options: CustomAbrOptions = {}): CustomAbrController {
  const defaultBw = Math.max(200_000, options.defaultBandwidthBps ?? DEFAULT_BANDWIDTH_BPS);
  const safetyFactor = Math.max(0.5, Math.min(0.98, options.safetyFactor ?? DEFAULT_SAFETY_FACTOR));
  const minBufferSec = Math.max(1, options.minBufferSec ?? DEFAULT_MIN_BUFFER_SEC);
  const targetBufferSec = Math.max(minBufferSec + 2, options.targetBufferSec ?? DEFAULT_TARGET_BUFFER_SEC);
  const switchIntervalMs = Math.max(0, options.switchIntervalMs ?? DEFAULT_SWITCH_INTERVAL_MS);

  const fastAlpha = Math.exp(-Math.LN2 / Math.max(0.5, options.fastHalfLifeSec ?? 2));
  const slowAlpha = Math.exp(-Math.LN2 / Math.max(1, options.slowHalfLifeSec ?? 8));
  const eventBus = options.eventBus ?? null;
  const now = options.now ?? (() => Date.now());
  const tvMaxBps = options.maxBitrateKbps ? options.maxBitrateKbps * 1000 : Number.POSITIVE_INFINITY;

  let hdcp: HdcpVersion = options.hdcpVersion ?? 'hdcp-2.2';
  let fastBw = defaultBw;
  let slowBw = defaultBw;
  let cmsdCapBps = Number.POSITIVE_INFINITY;
  let stallPenalty = 1.0;

  let variants: AbrVariantTrack[] = [];
  let activeVariant: AbrVariantTrack | null = null;
  let lastSwitchAtMs = -switchIntervalMs;
  let switchCount = 0;

  function getCaps(): { maxBps: number; maxHeight: number } {
    const hdcpCap = resolveHdcpResolutionCap(hdcp);
    const maxBps = Math.min(tvMaxBps, hdcpCap.maxBitrateKbps * 1000, cmsdCapBps);
    return { maxBps, maxHeight: hdcpCap.maxHeight };
  }

  function getBandwidthEstimateBps(): number {
    return Math.round(Math.min(fastBw, slowBw) * safetyFactor * stallPenalty);
  }

  function setVariants(next: readonly AbrVariantTrack[]): void {
    variants = [...next].sort((a, b) => a.bandwidthBps - b.bandwidthBps);
    if (activeVariant && !variants.some((v) => v.id === activeVariant?.id)) activeVariant = null;
  }

  function segmentDownloaded(deltaTimeMs: number, numBytes: number, cmsdMaxBitrateKbps?: number): void {
    if (typeof cmsdMaxBitrateKbps === 'number' && cmsdMaxBitrateKbps > 0) {
      cmsdCapBps = cmsdMaxBitrateKbps * 1000;
    }
    if (!Number.isFinite(deltaTimeMs) || deltaTimeMs <= 0 || !Number.isFinite(numBytes) || numBytes <= 0) return;

    const sampleBps = (numBytes * 8 * 1000) / deltaTimeMs;
    fastBw = fastBw * fastAlpha + sampleBps * (1 - fastAlpha);
    slowBw = slowBw * slowAlpha + sampleBps * (1 - slowAlpha);
    stallPenalty = Math.min(1.0, stallPenalty + 0.08);
  }

  function recordRebufferStall(): void {
    stallPenalty = Math.max(0.45, Number((stallPenalty * 0.72).toFixed(3)));
    eventBus?.emit('abr:stall-throttled', { stallPenalty, estimateBps: getBandwidthEstimateBps() });
  }

  function chooseVariant(bufferLevelSec: number, force = false): AbrVariantTrack | null {
    if (variants.length === 0) return null;

    const { maxBps, maxHeight } = getCaps();
    const eligible = variants.filter((v) => v.bandwidthBps <= maxBps && v.height <= maxHeight);
    const pool = eligible.length > 0 ? eligible : [variants[0]!];
    const estBps = getBandwidthEstimateBps();

    // BOLA (Spiteri et al.) buffer-occupancy utility blended with Dual-EWMA throughput ceiling
    const safeBuf = Math.max(0, Number.isFinite(bufferLevelSec) ? bufferLevelSec : 0);
    const minBw = Math.max(1, pool[0]!.bandwidthBps);
    const maxBw = Math.max(minBw, pool[pool.length - 1]!.bandwidthBps);
    const gammaP = 5;
    const vParam = (targetBufferSec - minBufferSec) / Math.max(0.1, Math.log(maxBw / minBw) + gammaP);

    let chosen = pool[0]!;
    let bestScore = -Infinity;
    for (const track of pool) {
      if (track.bandwidthBps > estBps && track !== pool[0]) continue;
      const utility = Math.log(track.bandwidthBps / minBw);
      const bolaScore = (vParam * (utility + gammaP) - safeBuf) / Math.max(1, track.bandwidthBps / minBw);
      const effectiveScore = safeBuf < minBufferSec ? -track.bandwidthBps : bolaScore;
      if (effectiveScore > bestScore) {
        bestScore = effectiveScore;
        chosen = track;
      }
    }

    const t = now();
    const isStepUp = activeVariant !== null && chosen.bandwidthBps > activeVariant.bandwidthBps;
    if (!force && isStepUp && activeVariant && pool.some((v) => v.id === activeVariant?.id) && t - lastSwitchAtMs < switchIntervalMs) {
      return activeVariant;
    }

    if (activeVariant?.id !== chosen.id) {
      const prevId = activeVariant?.id ?? null;
      activeVariant = chosen;
      lastSwitchAtMs = t;
      switchCount += 1;
      eventBus?.emit('abr:variant-selected', { from: prevId, to: chosen.id, bandwidthBps: chosen.bandwidthBps, height: chosen.height, estimateBps: estBps, bufferLevelSec: safeBuf });
    }

    return chosen;
  }

  function getTelemetry(): CustomAbrTelemetrySnapshot {
    const { maxBps, maxHeight } = getCaps();
    return Object.freeze({
      fastBandwidthBps: Math.round(fastBw),
      slowBandwidthBps: Math.round(slowBw),
      conservativeBandwidthBps: getBandwidthEstimateBps(),
      effectiveMaxBandwidthBps: Number.isFinite(maxBps) ? maxBps : 0,
      effectiveMaxHeight: maxHeight,
      stallPenaltyFactor: stallPenalty,
      switchCount,
      activeVariantId: activeVariant?.id ?? null,
    });
  }

  function reset(): void {
    fastBw = defaultBw;
    slowBw = defaultBw;
    cmsdCapBps = Number.POSITIVE_INFINITY;
    stallPenalty = 1.0;

    activeVariant = null;
    lastSwitchAtMs = -switchIntervalMs;
    switchCount = 0;
  }

  return Object.freeze({
    setVariants, segmentDownloaded, recordRebufferStall,
    setHdcpVersion(next: HdcpVersion) { hdcp = next; },
    getBandwidthEstimateBps, chooseVariant, getTelemetry, reset,
  });
}
