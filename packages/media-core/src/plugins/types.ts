import type { ErrorManager } from '@openwebclient/core/errorManager/index';
import type { PluginDescriptor } from '@openwebclient/core/types';

/** Single timestamped QoE telemetry event queued for batched beacon delivery. */
export interface QoeBeaconRecord {
  eventName: string;
  timestamp: number;
  payload: unknown;
}

/** Configuration for the batched QoE beacon transport, retry backoff, and unload hooks. */
export interface CreateQoeBeaconTransportOptions {
  endpointUrl: string;
  fetchImpl?: ((url: string, init?: { method?: string; headers?: Record<string, string>; body?: string; keepalive?: boolean }) => Promise<{ ok: boolean; status: number }>) | null;
  sendBeaconImpl?: ((url: string, data?: BodyInit | null) => boolean) | null;
  batchSize?: number;
  maxQueueSize?: number;
  flushIntervalMs?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  sleepImpl?: (ms: number) => Promise<void>;
  windowRef?: Pick<Window, 'addEventListener' | 'removeEventListener'> | null;
}

/** Lifecycle plugin managing queued QoE telemetry batching, flush, and delivery stats. */
export interface QoeBeaconTransport extends PluginDescriptor {
  enqueue(eventName: string, payload: unknown): number;
  flush(options?: { useBeacon?: boolean }): Promise<{ sent: number; failed: number }>;
  getPendingCount(): number;
  getStats(): { sentCount: number; failedCount: number; pendingCount: number; droppedCount: number };
}

/** Backend response from renewing a concurrent playback stream lease. */
export interface StreamLeaseResult {
  ok: boolean;
  evicted?: boolean;
  activeStreams?: number;
  maxConcurrentStreams?: number;
  reason?: string;
}

/** Configuration providing stream lease renewal/release callbacks and heartbeat cadence. */
export interface StreamKeepAlivePluginConfig {
  renewLease(args: { itemId: string; sessionToken?: string | null; positionSec: number }): Promise<StreamLeaseResult>;
  releaseLease?(args: { itemId: string; sessionToken?: string | null; positionSec: number }): Promise<unknown> | void;
  intervalMs?: number;
  errorManager?: ErrorManager | null;
  windowRef?: Pick<Window, 'addEventListener' | 'removeEventListener'> | null;
}

/** Lifecycle plugin renewing active stream leases and enforcing concurrency eviction. */
export interface StreamKeepAlivePlugin extends PluginDescriptor {
  tick(): Promise<StreamLeaseResult | null>;
  releaseNow(): Promise<void>;
  getLeaseState(): { active: boolean; itemId: string | null; evicted: boolean; renewalCount: number };
}

/** Playback checkpoint payload normalized before watch-history persistence. */
export interface WatchProgressPayload {
  videoId?: string | null;
  checkpoint?: number;
  durationSec?: number;
  audioLocale?: string;
}

/** Configuration supplying the watch-progress reporter callback and checkpoint interval. */
export interface WatchHistoryPluginConfig {
  reportProgress(args: {
    videoId: string;
    checkpointSec: number;
    durationSec?: number;
    audioLocale?: string;
  }): Promise<unknown> | unknown;
  intervalMs?: number;
  windowRef?: Pick<Window, 'addEventListener' | 'removeEventListener'> | null;
}

/** Lifecycle plugin submitting deduplicated watch-progress checkpoints and unload flushes. */
export interface WatchHistoryPlugin extends PluginDescriptor {
  submitProgress(payload: WatchProgressPayload | null | undefined): Promise<unknown>;
}
