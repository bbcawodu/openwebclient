import type {
  PluginDescriptor,
  PluginInstallContext,
  RouteState,
  Unsubscribe,
} from './types.ts';

/** Configuration providing the analytics `track` sink for `createAppAnalyticsPlugin`. */
export interface AppAnalyticsPluginConfig {
  track(eventName: string, payload: Record<string, unknown>): void;
}

/**
 * Self-registering application-level analytics plugin (RFC-001 §4.3–§4.4).
 * Automatically captures screen views, locale switches, error lifecycle,
 * feature flag mutations, and input modality shifts from the shared EventBus.
 */
export function createAppAnalyticsPlugin(config: AppAnalyticsPluginConfig): PluginDescriptor {
  if (!config || typeof config.track !== 'function') {
    throw new TypeError(
      'createAppAnalyticsPlugin: config must contain track function',
    );
  }

  let unsubscribers: Unsubscribe[] = [];

  function safeTrack(eventName: string, payload: Record<string, unknown>): void {
    try {
      config.track(eventName, payload);
    } catch (error: unknown) {
      console.warn(`app-analytics track failed for ${eventName}:`, error);
    }
  }

  return Object.freeze({
    name: 'app-analytics',

    install(context: PluginInstallContext = { eventBus: null, store: null }) {
      const { eventBus } = context;
      if (!eventBus) return;
      unsubscribers.push(
        eventBus.on<RouteState>('router:change', (route) => {
          safeTrack('navigation:screen_view', {
            path: route?.path ?? '/',
            view: route?.matched?.view ?? 'unknown',
            params: route?.params ?? {},
          });
        }),
        eventBus.on<{ locale?: string; dir?: string }>('i18n:change', (payload) => {
          safeTrack('settings:locale_change', {
            locale: payload?.locale,
            dir: payload?.dir,
          });
        }),
        eventBus.on<{ code?: string; category?: string; retryable?: boolean }>(
          'error:reported',
          (err) => {
            safeTrack('error:reported', {
              code: err?.code,
              category: err?.category,
              retryable: Boolean(err?.retryable),
            });
          },
        ),
        eventBus.on('error:cleared', () => {
          safeTrack('error:cleared', {});
        }),
        eventBus.on<{ flagName?: string; value?: unknown }>('flags:updated', (payload) => {
          safeTrack('flags:updated', {
            flagName: payload?.flagName,
            value: payload?.value,
          });
        }),
        eventBus.on<{ mode?: string; previous?: string }>('input:mode-change', (payload) => {
          safeTrack('input:mode_change', {
            mode: payload?.mode,
            previous: payload?.previous,
          });
        }),
      );
    },

    destroy() {
      for (const unsub of unsubscribers) {
        if (typeof unsub === 'function') unsub();
      }
      unsubscribers = [];
    },
  });
}
