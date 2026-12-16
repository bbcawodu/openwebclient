import type {
  PluginDescriptor,
  PluginInstallContext,
  Unsubscribe,
} from '@openwebclient/core/types';

/** Configuration injecting the QoS metric sink callback for playback health events. */
export interface PlayerQoSPluginConfig {
  recordMetric(eventName: string, payload: unknown): void;
}

export function createPlayerQoSPlugin(config: PlayerQoSPluginConfig): PluginDescriptor {
  if (!config || typeof config.recordMetric !== 'function') {
    throw new TypeError(
      'createPlayerQoSPlugin: config must contain recordMetric function',
    );
  }

  let unsubscribers: Unsubscribe[] = [];

  return Object.freeze({
    name: 'player-qos',

    install(context: PluginInstallContext = { eventBus: null, store: null }) {
      const { eventBus } = context;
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
            } catch (error: unknown) {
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
