export function createTelemetryPipeline({
  deviceContext = null,
  sinks = [],
  eventBus = null,
} = {}) {
  const queue = [];

  function track(eventName, properties = {}) {
    const envelope = Object.freeze({
      eventName,
      timestamp: Date.now(),
      targetId: deviceContext?.targetId ?? 'unknown',
      clientClass: deviceContext?.clientClass ?? 'browser',
      properties,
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

  return Object.freeze({
    track,
    getEvents: () => queue.slice(),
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
