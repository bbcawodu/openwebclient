/** Host-supplied state readers and key injector exposed through the automation bridge. */
export interface AutomationBridgeTarget {
  getRoute(): string;
  getFocusedId(): string | null;
  getPlaybackMetrics(): Record<string, unknown>;
  getFeatureFlags(): Record<string, unknown>;
  dispatchRemoteKey(key: string, keyCode?: number): unknown;
}

/** Versioned read-and-dispatch interface attached to `globalThis.__OPENCLIENT_AUTOMATION__`. */
export interface AutomationBridgeApi {
  readonly version: '1.0';
  getRoute(): string;
  getFocusedId(): string | null;
  getPlaybackMetrics(): Record<string, unknown>;
  getFeatureFlags(): Record<string, unknown>;
  dispatchRemoteKey(key: string, keyCode?: number): unknown;
  getDiagnosticsSnapshot(): Record<string, unknown>;
}

/**
 * Opt-in Suitest / Appium / Playwright automation bridge installed on
 * `runtimeGlobal.__OPENCLIENT_AUTOMATION__` for deterministic TV/console E2E verification.
 */
export function installAutomationBridge(options: {
  target: AutomationBridgeTarget;
  enabled?: boolean;
  runtimeGlobal?: Record<string, unknown> | null;
}): { api: AutomationBridgeApi | null; uninstall(): void } {
  const { target, enabled = true } = options;
  const host =
    options.runtimeGlobal ??
    (typeof globalThis !== 'undefined' ? (globalThis as unknown as Record<string, unknown>) : null);

  if (!enabled || !host) {
    return { api: null, uninstall: () => {} };
  }

  const api: AutomationBridgeApi = Object.freeze({
    version: '1.0',
    getRoute: () => target.getRoute(),
    getFocusedId: () => target.getFocusedId(),
    getPlaybackMetrics: () => target.getPlaybackMetrics(),
    getFeatureFlags: () => target.getFeatureFlags(),
    dispatchRemoteKey: (key: string, keyCode?: number) => target.dispatchRemoteKey(key, keyCode),
    getDiagnosticsSnapshot: () => ({
      route: target.getRoute(),
      focusedId: target.getFocusedId(),
      playback: target.getPlaybackMetrics(),
      flags: target.getFeatureFlags(),
    }),
  });

  host['__OPENCLIENT_AUTOMATION__'] = api;

  return {
    api,
    uninstall: () => {
      if (host['__OPENCLIENT_AUTOMATION__'] === api) {
        delete host['__OPENCLIENT_AUTOMATION__'];
      }
    },
  };
}
