import {
  COMPONENT_REGISTRY,
  DEVICE_TARGET_OPTIONS,
  getActiveTheme,
  installAutomationBridge,
  listThemePresets,
  type ClientRouter,
  type DevToolsLayoutControl,
  type DeviceContext,
  type EventBus,
  type InputManager,
  type PlaybackEngine,
  type SbcDevToolsOverlay,
} from '../src/index.ts';

/** Runtime accessors passed to the workbench DevTools overlay and automation bridge. */
export interface WorkbenchDevToolsContext {
  overlayEl?: SbcDevToolsOverlay | null;
  getDeviceContext(): DeviceContext;
  getInputManager(): InputManager;
  getPlayer(): PlaybackEngine;
  getBackendFlavor(): string;
  getBackendId(): string;
  getCapabilitySummary(): string;
  getLayoutControl?(): DevToolsLayoutControl;
  getTelemetrySnapshot(): Record<string, unknown>;
  onSelectTheme(themeId: string): void;
  onSelectTarget(targetId: string): void;
  onSelectBackend(flavor: string): void;
  onToggleLayoutStrict?(enabled: boolean): void;
  onSelectLayoutMode?(mode: string): void;
  onSelectLayoutScale?(scale01: number): void;
  onToggleOpen?(open: boolean, overlay: SbcDevToolsOverlay): void;
  router: ClientRouter;
  eventBus: EventBus;
}

const BACKEND_OPTIONS = Object.freeze([
  { id: 'jellyfin', label: 'Jellyfin Server' },
  { id: 'ott', label: 'Streaming OTT' },
]);

/** Wires the production-blended `sbc-devtools-overlay` (Theme, Target, Source, Flags, Telemetry) and automation bridge. */
export function mountWorkbenchDevTools(ctx: WorkbenchDevToolsContext): {
  sync(): void;
  toggle(): void;
  isOpen(): boolean;
  close(): void;
  teardown(): void;
} {
  const flags: Record<string, boolean> = {
    skipIntro: true,
    upNext: true,
    bifThumbnails: true,
    ssaiSeekLock: true,
  };
  const recentEvents: Array<{ eventName: string; timestamp: number }> = [];
  const overlay =
    ctx.overlayEl ?? (document.createElement('sbc-devtools-overlay') as SbcDevToolsOverlay);
  if (!ctx.overlayEl) document.body.appendChild(overlay);

  const offBus = ctx.eventBus.on('*', (ev) => {
    const evObj = ev && typeof ev === 'object' ? (ev as { type?: string }) : null;
    recentEvents.push({ eventName: String(evObj?.type || 'event'), timestamp: Date.now() });
    if (recentEvents.length > 20) recentEvents.shift();
    if (overlay.open) sync();
  });

  function sync(): void {
    const layoutControl = ctx.getLayoutControl?.();
    if (layoutControl) flags['strictBinding'] = layoutControl.strictBinding;

    overlay.snapshot = {
      targetId: ctx.getDeviceContext().targetId,
      targetOptions: DEVICE_TARGET_OPTIONS.map((t) => ({ id: t.id, label: t.label })),
      themeId: getActiveTheme().id,
      themeOptions: listThemePresets().map((p) => ({ id: p.id, label: p.label })),
      backendId: ctx.getBackendId(),
      backendFlavor: ctx.getBackendFlavor(),
      backendOptions: BACKEND_OPTIONS,
      capabilitySummary: ctx.getCapabilitySummary(),
      layoutControl,
      route: ctx.router.getCurrent().path,
      basePath: ctx.router.basePath,
      flags: { ...flags },
      qos: {
        registeredComponents: Object.keys(COMPONENT_REGISTRY).length,
        playbackStatus: ctx.getPlayer().getState().status,
        ...ctx.getTelemetrySnapshot(),
      },
      recentEvents,
    };
  }

  document.addEventListener('sbc-devtools-flag-toggle', (e) => {
    const detail = (e as CustomEvent<{ key?: string; value?: unknown }>).detail;
    if (detail?.key) {
      flags[detail.key] = Boolean(detail.value);
      if (detail.key === 'strictBinding') ctx.onToggleLayoutStrict?.(Boolean(detail.value));
      sync();
    }
  });

  document.addEventListener('sbc-devtools-layout-strict-change', (e) => {
    const enabled = Boolean((e as CustomEvent<{ strictBinding?: boolean }>).detail?.strictBinding);
    ctx.onToggleLayoutStrict?.(enabled);
    sync();
  });

  document.addEventListener('sbc-devtools-layout-mode-change', (e) => {
    const mode = (e as CustomEvent<{ mode?: string }>).detail?.mode;
    if (mode) {
      ctx.onSelectLayoutMode?.(mode);
      sync();
    }
  });

  document.addEventListener('sbc-devtools-layout-scale-change', (e) => {
    const scale01 = Number((e as CustomEvent<{ scale01?: number }>).detail?.scale01);
    if (Number.isFinite(scale01)) {
      ctx.onSelectLayoutScale?.(scale01);
      sync();
    }
  });

  document.addEventListener('sbc-devtools-theme-change', (e) => {
    const themeId = (e as CustomEvent<{ themeId?: string }>).detail?.themeId;
    if (themeId) {
      ctx.onSelectTheme(themeId);
      sync();
    }
  });

  document.addEventListener('sbc-devtools-target-change', (e) => {
    const targetId = (e as CustomEvent<{ targetId?: string }>).detail?.targetId;
    if (targetId) {
      ctx.onSelectTarget(targetId);
      sync();
    }
  });

  document.addEventListener('sbc-devtools-source-change', (e) => {
    const flavor = (e as CustomEvent<{ flavor?: string }>).detail?.flavor;
    if (flavor) {
      ctx.onSelectBackend(flavor);
      sync();
    }
  });

  document.addEventListener('sbc-devtools-toggle', (e) => {
    const open = Boolean((e as CustomEvent<{ open?: boolean }>).detail?.open);
    ctx.onToggleOpen?.(open, overlay);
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

  sync();

  return {
    sync,
    toggle: () => {
      overlay.open = !overlay.open;
      ctx.onToggleOpen?.(overlay.open, overlay);
    },
    isOpen: () => overlay.open,
    close: () => {
      overlay.open = false;
      ctx.onToggleOpen?.(false, overlay);
    },
    teardown: () => offBus(),
  };
}
