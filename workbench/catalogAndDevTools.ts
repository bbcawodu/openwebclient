import {
  COMPONENT_REGISTRY,
  installAutomationBridge,
  type ClientRouter,
  type DeviceContext,
  type EventBus,
  type InputManager,
  type PlaybackEngine,
  type SbcDevToolsOverlay,
} from '../src/index.ts';

/** Runtime accessors passed to the workbench DevTools overlay and automation bridge. */
export interface WorkbenchDevToolsContext {
  getDeviceContext(): DeviceContext;
  getInputManager(): InputManager;
  getPlayer(): PlaybackEngine;
  router: ClientRouter;
  eventBus: EventBus;
}

/**
 * Mounts the interactive `sbc-devtools-overlay`, exposes an interactive
 * 33-component catalog badge, and installs the opt-in automation bridge.
 */
export function mountWorkbenchDevTools(ctx: WorkbenchDevToolsContext): () => void {
  const flags: Record<string, boolean> = {
    skipIntro: true,
    upNext: true,
    bifThumbnails: true,
    ssaiSeekLock: true,
  };
  const recentEvents: Array<{ eventName: string; timestamp: number }> = [];
  const offBus = ctx.eventBus.on('*', (ev) => {
    const evObj = ev && typeof ev === 'object' ? (ev as { type?: string }) : null;
    recentEvents.push({ eventName: String(evObj?.type || 'event'), timestamp: Date.now() });
    if (recentEvents.length > 20) recentEvents.shift();
    syncOverlay();
  });

  const overlay = document.createElement('sbc-devtools-overlay') as SbcDevToolsOverlay;
  document.body.appendChild(overlay);

  function syncOverlay(): void {
    overlay.snapshot = {
      targetId: ctx.getDeviceContext().targetId,
      backendId: 'workbench-local',
      basePath: ctx.router.basePath,
      flags: { ...flags },
      qos: {
        registeredComponents: Object.keys(COMPONENT_REGISTRY).length,
        playbackStatus: ctx.getPlayer().getState().status,
      },
      recentEvents,
    };
  }

  document.addEventListener('sbc-devtools-flag-toggle', (e) => {
    const detail = (e as CustomEvent<{ key?: string; value?: boolean }>).detail;
    if (detail?.key) {
      flags[detail.key] = Boolean(detail.value);
      syncOverlay();
    }
  });

  installAutomationBridge({
    target: {
      getRoute: () => ctx.router.getCurrent().path,
      getFocusedId: () => ctx.getInputManager().getFocusedId(),
      getPlaybackMetrics: () => ({ status: ctx.getPlayer().getState().status }),
      getFeatureFlags: () => ({ ...flags }),
      dispatchRemoteKey: (key, keyCode) => ctx.getInputManager().handleKeyEvent({ key, keyCode }),
    },
  });

  syncOverlay();
  return () => {
    offBus();
  };
}
