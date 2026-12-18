import {
  bindContainerDisplayMatrix,
  type ContainerDisplayMatrixController,
  type DevToolsLayoutControl,
  type DevToolsOptionItem,
  type DeviceContext,
  type DisplayLayoutMode,
  type DisplayNavChrome,
  type ResolvedDisplayLayout,
  type SbcSideNav,
  type SideNavLayout,
} from '../src/index.ts';

/** Selectable Display Matrix modes surfaced inside the Workbench DevTools drawer. */
export const WORKBENCH_LAYOUT_MODE_OPTIONS: ReadonlyArray<DevToolsOptionItem> = Object.freeze([
  { id: 'auto', label: 'Auto (Matrix)' },
  { id: 'mobile-compact', label: 'Mobile Compact' },
  { id: 'mobile-landscape', label: 'Mobile Landscape' },
  { id: 'tablet-split', label: 'Tablet Split' },
  { id: 'desktop-standard', label: 'Desktop Standard' },
  { id: 'desktop-wide', label: 'Desktop Wide' },
  { id: 'tv-compact', label: 'TV Compact' },
  { id: 'tv-10ft', label: 'TV 10ft' },
]);

/** High-level Workbench layout bridge managing container observation, nav chrome, and DevTools controls. */
export interface WorkbenchDisplayBridge {
  readonly controller: ContainerDisplayMatrixController;
  applyCurrent(): ResolvedDisplayLayout;
  getLayoutControl(): DevToolsLayoutControl;
  toggleStrict(enabled: boolean): void;
  selectMode(mode: string): void;
  selectScale(scale01: number): void;
  setDeviceContext(device: DeviceContext): void;
  disconnect(): void;
}

/** Maps Display Matrix `navChrome` to `<sbc-side-nav>` `layout` and `collapsible` state. */
export function resolveSideNavBinding(navChrome: DisplayNavChrome): {
  readonly layout: SideNavLayout;
  readonly collapsible: boolean;
} {
  if (navChrome === 'collapsed-rail') return { layout: 'rail', collapsible: false };
  if (navChrome === 'bottom-bar') return { layout: 'bottom-bar', collapsible: false };
  if (navChrome === 'top-bar-drawer') return { layout: 'drawer', collapsible: true };

  return { layout: 'top-bar', collapsible: false };
}

/** Projects a resolved Display Matrix layout onto `<sbc-side-nav>` and optional scale-dogfood container sizing. */
export function applyWorkbenchDisplayLayout(
  shellEl: HTMLElement | null,
  navEl: SbcSideNav | null,
  layout: ResolvedDisplayLayout,
): void {
  if (navEl) {
    const binding = resolveSideNavBinding(layout.navChrome);
    navEl.layout = binding.layout;
    navEl.collapsible = binding.collapsible;
  }

  if (!shellEl) return;

  if (!layout.strictBinding && (layout.overrideSource === 'scale' || layout.overrideSource === 'api' || layout.overrideSource === 'query') && layout.containerWidth > 0) {
    shellEl.style.maxWidth = `${layout.containerWidth}px`;
    shellEl.style.marginInline = 'auto';
    shellEl.setAttribute('data-dogfood-preview', 'true');
  } else {
    shellEl.style.removeProperty('max-width');
    shellEl.style.removeProperty('margin-inline');
    shellEl.removeAttribute('data-dogfood-preview');
  }
}

/** Creates the live Workbench Display Matrix bridge bound to `.shell` and `<sbc-side-nav>`. */
export function createWorkbenchDisplayBridge(opts: {
  shellEl: HTMLElement | null;
  navEl: SbcSideNav | null;
  getDeviceContext: () => DeviceContext;
  onSync: () => void;
}): WorkbenchDisplayBridge {
  let selectedOverride: DisplayLayoutMode | 'auto' = 'auto';

  const controller = bindContainerDisplayMatrix(opts.shellEl ?? document.documentElement, opts.getDeviceContext, {
    querySearch: window.location.search,
    onChange: (layout) => {
      applyWorkbenchDisplayLayout(opts.shellEl, opts.navEl, layout);
      opts.onSync();
    },
  });

  return {
    controller,
    applyCurrent: () => {
      const layout = controller.getLayout();
      applyWorkbenchDisplayLayout(opts.shellEl, opts.navEl, layout);
      return layout;
    },
    getLayoutControl: () => {
      const layout = controller.getLayout();
      return {
        activeMode: layout.mode,
        navChrome: layout.navChrome,
        strictBinding: layout.strictBinding,
        isOverridden: layout.isOverridden,
        overrideMode: layout.strictBinding ? 'auto' : selectedOverride,
        scale01: layout.scale01,
        containerWidth: layout.containerWidth,
        containerHeight: layout.containerHeight,
        modeOptions: WORKBENCH_LAYOUT_MODE_OPTIONS,
      };
    },
    toggleStrict: (enabled) => {
      if (enabled) { selectedOverride = 'auto'; controller.setOverrideMode(null); controller.setOverrideScale(null); }
      controller.setStrictBinding(enabled);
    },
    selectMode: (mode) => {
      selectedOverride = mode === 'auto' ? 'auto' : (mode as DisplayLayoutMode);
      if (mode === 'auto') { controller.setOverrideMode(null); controller.setOverrideScale(null); controller.setStrictBinding(true); }
      else controller.setOverrideMode(mode as DisplayLayoutMode);
    },
    selectScale: (scale01) => {
      selectedOverride = 'auto';
      controller.setOverrideScale(scale01);
      applyWorkbenchDisplayLayout(opts.shellEl, opts.navEl, controller.getLayout());
    },
    setDeviceContext: (device) => { controller.setDeviceContext(device); },
    disconnect: () => controller.disconnect(),
  };
}
