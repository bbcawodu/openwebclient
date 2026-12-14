/**
 * Self-registering QoS/QoE telemetry subscriber plugin (RFC-001 §4.3–§4.4).
 */
export function createPlayerQoSPlugin(config) {
  if (!config || typeof config.recordMetric !== 'function') {
    throw new TypeError(
      'createPlayerQoSPlugin: config must contain recordMetric function',
    );
  }

  let unsubscribers = [];

  return Object.freeze({
    name: 'player-qos',

    install({ eventBus } = {}) {
      if (!eventBus) return;
      const qosEvents = [
        'playback:stall',
        'playback:recovered',
        'playback:gap-jumped',
        'playback:bitrate-changed',
        'drm:error',
        'error:reported',
      ];
      for (const eventName of qosEvents) {
        unsubscribers.push(
          eventBus.on(eventName, function onPlayerQoSEvent(payload) {
            try {
              config.recordMetric(eventName, payload);
            } catch (error) {
              console.warn(`player-qos recordMetric failed for ${eventName}:`, error);
            }
          }),
        );
      }
    },

    destroy() {
      for (const unsub of unsubscribers) {
        if (typeof unsub === 'function') unsub();
      }
      unsubscribers = [];
    },
  });
}
