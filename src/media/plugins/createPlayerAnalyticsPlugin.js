/**
 * Self-registering player analytics subscriber plugin (RFC-001 §4.3–§4.4).
 * Zero coupling to playback engine internals; attaches purely via `eventBus`.
 */
export function createPlayerAnalyticsPlugin(config) {
  if (!config || typeof config.track !== 'function') {
    throw new TypeError(
      'createPlayerAnalyticsPlugin: config must contain track function',
    );
  }

  let unsubscribers = [];

  return Object.freeze({
    name: 'player-analytics',

    install({ eventBus } = {}) {
      if (!eventBus) return;
      const events = [
        'playback:loaded',
        'playback:play',
        'playback:pause',
        'playback:skip',
        'playback:heartbeat',
        'playback:ended',
        'playback:stopped',
        'playback:error',
        'playback:concurrency-limit',
        'playback:audio-change',
        'playback:subtitle-change',
        'playback:rate-change',
        'playback:ad-start',
        'playback:ad-end',
        'ads:impression',
        'ads:firstQuartile',
        'ads:midpoint',
        'ads:thirdQuartile',
        'ads:complete',
        'ads:pod-complete',
        'drm:system-selected',
        'drm:license-updated',
        'drm:error',
      ];
      for (const eventName of events) {
        unsubscribers.push(
          eventBus.on(eventName, function onPlayerAnalyticsEvent(payload) {
            try {
              config.track(eventName, payload);
            } catch (error) {
              console.warn(`player-analytics track failed for ${eventName}:`, error);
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
