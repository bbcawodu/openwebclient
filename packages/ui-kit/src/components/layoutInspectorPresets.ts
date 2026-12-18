import type { DisplayDeviceInput, ResolvedDisplayLayout } from '../layout/displayTypes.ts';

/** Device preset profile selectable in `<sbc-layout-inspector>`. */
export interface LayoutInspectorDevicePreset {
  readonly id: string;
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly device: DisplayDeviceInput;
  readonly lowMemoryMode: boolean;
}

/** Breakpoint tick widths rendered along the continuous `0 -> 1` scrub bar. */
export const LAYOUT_BREAKPOINT_TICKS: ReadonlyArray<number> = Object.freeze([
  320, 640, 1024, 1440, 1920,
]);

/** Real `DeviceContext` presets spanning mobile, tablet, desktop, and Smart TV targets. */
export const LAYOUT_INSPECTOR_PRESETS: ReadonlyArray<LayoutInspectorDevicePreset> = Object.freeze([
  Object.freeze({
    id: 'mobile-portrait',
    label: 'Mobile 390×844 Touch',
    width: 390,
    height: 844,
    lowMemoryMode: false,
    device: Object.freeze({ targetId: 'mobile-web', clientClass: 'browser', supportsTouch: true, supportsPointer: false, inputMode: 'touch' }),
  }),
  Object.freeze({
    id: 'mobile-landscape',
    label: 'Landscape 667×375 Short-H',
    width: 667,
    height: 375,
    lowMemoryMode: false,
    device: Object.freeze({ targetId: 'mobile-web', clientClass: 'browser', supportsTouch: true, supportsPointer: false, inputMode: 'touch' }),
  }),
  Object.freeze({
    id: 'tablet-split',
    label: 'Tablet 768×1024 Touch',
    width: 768,
    height: 1024,
    lowMemoryMode: false,
    device: Object.freeze({ targetId: 'mobile-web', clientClass: 'browser', supportsTouch: true, supportsPointer: true, inputMode: 'touch' }),
  }),
  Object.freeze({
    id: 'desktop-standard',
    label: 'Desktop 1280×720 Pointer',
    width: 1280,
    height: 720,
    lowMemoryMode: false,
    device: Object.freeze({ targetId: 'desktop-web', clientClass: 'browser', supportsPointer: true, supportsTouch: false, inputMode: 'pointer' }),
  }),
  Object.freeze({
    id: 'desktop-wide',
    label: 'Wide 1600×900',
    width: 1600,
    height: 900,
    lowMemoryMode: false,
    device: Object.freeze({ targetId: 'desktop-web', clientClass: 'browser', supportsPointer: true, supportsTouch: false, inputMode: 'pointer' }),
  }),
  Object.freeze({
    id: 'tv-720p',
    label: 'TV 720p D-Pad Low-RAM',
    width: 1280,
    height: 720,
    lowMemoryMode: true,
    device: Object.freeze({ targetId: 'tizen', clientClass: 'smart-tv', supportsGamepad: true, supportsPointer: false, inputMode: 'dpad' }),
  }),
  Object.freeze({
    id: 'tv-1080p',
    label: 'TV 1080p D-Pad',
    width: 1920,
    height: 1080,
    lowMemoryMode: false,
    device: Object.freeze({ targetId: 'webos', clientClass: 'smart-tv', supportsGamepad: true, supportsPointer: false, inputMode: 'dpad' }),
  }),
]);

/** Looks up a preset by its stable identifier. */
export function findLayoutInspectorPreset(presetId: string): LayoutInspectorDevicePreset | null {
  return LAYOUT_INSPECTOR_PRESETS.find((preset) => preset.id === presetId) ?? null;
}

/** Builds a shareable URL search string encoding Display Matrix mode, scale, and WxH overrides. */
export function buildLayoutInspectorQuery(
  layout: ResolvedDisplayLayout,
  baseSearch = '',
): string {
  const params = new URLSearchParams(baseSearch);
  params.delete('layout');
  params.delete('layoutScale');
  params.delete('layoutW');
  params.delete('layoutH');

  if (!layout.strictBinding && layout.isOverridden) {
    params.set('layout', layout.mode);
    params.set('layoutScale', layout.scale01.toFixed(2));
    params.set('layoutW', String(Math.round(layout.containerWidth)));
    params.set('layoutH', String(Math.round(layout.containerHeight)));
  }

  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}

/** Safely syncs the shareable layout query into `window.history.replaceState` when available. */
export function syncLayoutInspectorUrl(querySearch: string): boolean {
  if (typeof window === 'undefined' || !window.location || typeof window.history?.replaceState !== 'function') {
    return false;
  }

  const protocol = window.location.protocol || '';
  if (protocol !== 'http:' && protocol !== 'https:') return false;

  const nextUrl = `${window.location.pathname}${querySearch}${window.location.hash || ''}`;
  window.history.replaceState(window.history.state, '', nextUrl);
  return true;
}
