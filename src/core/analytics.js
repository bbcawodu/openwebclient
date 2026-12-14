export function createTelemetryPipeline({
  deviceContext = null,
  sinks = [],
  eventBus = null,
  sessionId = `sess-${Date.now().toString(36)}`,
  initialContext = {},
} = {}) {
  const queue = [];
  let context = { ...initialContext };

  function setContext(patch = {}) {
    if (!patch || typeof patch !== 'object') return { ...context };
    context = { ...context, ...patch };
    return { ...context };
  }

  function track(eventName, properties = {}) {
    const envelope = Object.freeze({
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

  function flush() {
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

export function createAccessibilityAnnouncer({ ttsAdapter = null, eventBus = null } = {}) {
  function announce(message, { politeness = 'polite' } = {}) {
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
