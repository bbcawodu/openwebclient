import type {
  AccessibilityAnnouncer,
  EventBus,
  TelemetryEnvelope,
  TelemetryPipeline,
} from './types.ts';

/** Minimal device identity subset stamped onto every emitted telemetry envelope. */
export interface TelemetryDeviceContextLike {
  targetId?: string;
  clientClass?: string;
}

/** Configuration for `createTelemetryPipeline` including sinks, session ID, and base context. */
export interface CreateTelemetryPipelineOptions {
  deviceContext?: TelemetryDeviceContextLike | null;
  sinks?: ReadonlyArray<(envelope: TelemetryEnvelope) => void>;
  eventBus?: EventBus | null;
  sessionId?: string;
  initialContext?: Record<string, unknown>;
}

export function createTelemetryPipeline({
  deviceContext = null,
  sinks = [],
  eventBus = null,
  sessionId = `sess-${Date.now().toString(36)}`,
  initialContext = {},
}: CreateTelemetryPipelineOptions = {}): TelemetryPipeline {
  const queue: TelemetryEnvelope[] = [];
  let context: Record<string, unknown> = { ...initialContext };

  function setContext(patch: Record<string, unknown> = {}): Record<string, unknown> {
    if (!patch || typeof patch !== 'object') return { ...context };
    context = { ...context, ...patch };
    return { ...context };
  }

  function track(
    eventName: string,
    properties: Record<string, unknown> = {},
  ): TelemetryEnvelope {
    const envelope: TelemetryEnvelope = Object.freeze({
      eventName,
      timestamp: Date.now(),
      sessionId,
      targetId: deviceContext?.targetId ?? 'unknown',
      clientClass: deviceContext?.clientClass ?? 'browser',
      context: Object.freeze({ ...context }),
      properties: Object.freeze({ ...context, ...properties }),
    });
    queue.push(envelope);

    for (const sink of sinks) {
      try {
        sink(envelope);
      } catch {
        // Telemetry sink failures must never crash client playback or navigation.
      }
    }

    if (eventBus) {
      eventBus.emit('telemetry:tracked', envelope);
    }
    return envelope;
  }

  function flush(): TelemetryEnvelope[] {
    const flushed = queue.splice(0, queue.length);
    if (eventBus && flushed.length > 0) {
      eventBus.emit('telemetry:flushed', { count: flushed.length, sessionId });
    }
    return flushed;
  }

  return Object.freeze({
    sessionId,
    track,
    setContext,
    getContext: () => ({ ...context }),
    getEvents: () => queue.slice(),
    flush,
    clear: () => {
      queue.length = 0;
    },
  });
}

/** Optional TTS callback and EventBus wiring for `createAccessibilityAnnouncer`. */
export interface CreateAccessibilityAnnouncerOptions {
  ttsAdapter?: ((text: string, politeness: 'polite' | 'assertive') => void) | null;
  eventBus?: EventBus | null;
}

export function createAccessibilityAnnouncer({
  ttsAdapter = null,
  eventBus = null,
}: CreateAccessibilityAnnouncerOptions = {}): AccessibilityAnnouncer {
  function announce(
    message: string,
    { politeness = 'polite' }: { politeness?: 'polite' | 'assertive' } = {},
  ): void {
    const text = String(message || '').trim();
    if (!text) return;
    if (typeof ttsAdapter === 'function') {
      ttsAdapter(text, politeness);
    }
    if (eventBus) {
      eventBus.emit('a11y:announce', { text, politeness });
    }
  }

  return Object.freeze({ announce });
}
