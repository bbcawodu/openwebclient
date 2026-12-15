import type { ConsentManager } from './consentManager.ts';
import type { TelemetryEnvelope } from './types.ts';

export interface SentryLike {
  captureException(err: unknown, context?: Record<string, unknown>): void;
  addBreadcrumb?(crumb: { category: string; message: string; data?: Record<string, unknown> }): void;
}

export interface DatadogRumLike {
  addAction(name: string, context?: Record<string, unknown>): void;
  addError(error: unknown, context?: Record<string, unknown>): void;
}

export interface MuxDataLike {
  emit(eventName: string, data?: Record<string, unknown>): void;
}

export interface SegmentLike {
  track(eventName: string, properties?: Record<string, unknown>): void;
  identify?(userId: string, traits?: Record<string, unknown>): void;
}

export interface ObservabilitySinks {
  readonly telemetrySink: (event: TelemetryEnvelope) => void;
  captureError(error: unknown, context?: Record<string, unknown>): void;
  identifyUser(userId: string, traits?: Record<string, unknown>): void;
}

/**
 * Consent-gated, dependency-injected observability adapters for Sentry,
 * Datadog RUM, Mux Data, and Segment/Conviva without bundling vendor SDKs.
 */
export function createObservabilitySinks(options: {
  consentManager?: ConsentManager | null;
  sentry?: SentryLike | null;
  datadogRum?: DatadogRumLike | null;
  muxData?: MuxDataLike | null;
  segment?: SegmentLike | null;
} = {}): ObservabilitySinks {
  const {
    consentManager = null,
    sentry = null,
    datadogRum = null,
    muxData = null,
    segment = null,
  } = options;

  function canEmitAnalytics(): boolean {
    return consentManager ? consentManager.canTrack('analytics') : true;
  }

  function telemetrySink(event: TelemetryEnvelope): void {
    if (!canEmitAnalytics()) return;
    const payload = { ...event.properties, ts: event.timestamp };
    datadogRum?.addAction(event.eventName, payload);
    segment?.track(event.eventName, payload);
    if (event.eventName.startsWith('playback:') || event.eventName.startsWith('player:')) {
      muxData?.emit(event.eventName, payload);
    }
    sentry?.addBreadcrumb?.({
      category: 'telemetry',
      message: event.eventName,
      data: payload,
    });
  }

  function captureError(error: unknown, context: Record<string, unknown> = {}): void {
    // Crash diagnostics are necessary operational telemetry; respect PII minimization.
    sentry?.captureException(error, context);
    if (canEmitAnalytics()) {
      datadogRum?.addError(error, context);
    }
  }

  function identifyUser(userId: string, traits: Record<string, unknown> = {}): void {
    if (!canEmitAnalytics() || !userId.trim()) return;
    segment?.identify?.(userId, traits);
  }

  return Object.freeze({
    telemetrySink,
    captureError,
    identifyUser,
  });
}
