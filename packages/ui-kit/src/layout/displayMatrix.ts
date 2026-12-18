import type {
  ContainerDimensions, DisplayDensity, DisplayDeviceInput, DisplayDiagramMode,
  DisplayHeroDensity, DisplayLayoutMode, DisplayLayoutPreset, DisplayNavChrome,
  DisplayOverrideOptions, DisplayOverrideSource, DisplayScaleRange,
  DisplayScaleSample, ResolvedDisplayLayout,
} from './displayTypes.ts';

export type * from './displayTypes.ts';

/** Default `320px -> 1920px` pixel span for continuous `0 -> 1` scale. */
export const DEFAULT_SCALE_RANGE: DisplayScaleRange = Object.freeze({ minWidth: 320, maxWidth: 1920 });

const row = (
  mode: DisplayLayoutMode, navChrome: DisplayNavChrome, gridColumns: number,
  density: DisplayDensity, heroDensity: DisplayHeroDensity,
  diagramMode: DisplayDiagramMode, minHitTargetPx: number,
): DisplayLayoutPreset => Object.freeze({ mode, navChrome, gridColumns, density, heroDensity, diagramMode, minHitTargetPx });

/** Canonical Display Matrix presets indexed by `DisplayLayoutMode`. */
export const DISPLAY_LAYOUT_MATRIX: Readonly<Record<DisplayLayoutMode, DisplayLayoutPreset>> = Object.freeze({
  'mobile-compact': row('mobile-compact', 'bottom-bar', 1, 'compact', 'compact', 'stacked', 44),
  'mobile-landscape': row('mobile-landscape', 'top-bar-drawer', 2, 'compact', 'compact', 'horizontal', 40),
  'tablet-split': row('tablet-split', 'top-bar-drawer', 2, 'comfortable', 'standard', 'horizontal', 44),
  'desktop-standard': row('desktop-standard', 'top-bar', 3, 'comfortable', 'standard', 'horizontal', 40),
  'desktop-wide': row('desktop-wide', 'top-bar', 4, 'spacious', 'cinema', 'horizontal', 40),
  'tv-compact': row('tv-compact', 'collapsed-rail', 3, 'comfortable', 'standard', 'horizontal', 48),
  'tv-10ft': row('tv-10ft', 'collapsed-rail', 4, 'spacious', 'cinema', 'horizontal', 48),
});

const TV_RE = /^(tizen|webos|vidaa|vizio|firetv|android-tv|tvos|roku|playstation|xbox|nintendo|smart-tv|tv|console)/i;
const clamp01 = (v: number): number => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);
const isMode = (v: string | null | undefined): v is DisplayLayoutMode => Boolean(v && v in DISPLAY_LAYOUT_MATRIX);
const isTv = (d: DisplayDeviceInput): boolean =>
  d.clientClass === 'smart-tv' || d.clientClass === 'console' || d.clientClass === 'tv' ||
  d.inputMode === 'dpad' || d.inputMode === 'gamepad' || Boolean(d.targetId && TV_RE.test(d.targetId));

/** Maps normalized `0 -> 1` scale to container width in px. */
export function scaleToContainerWidth(scale01: number, range: DisplayScaleRange = DEFAULT_SCALE_RANGE): number {
  return Math.round(range.minWidth + clamp01(scale01) * (range.maxWidth - range.minWidth));
}

/** Maps container width in px to clamped `0 -> 1` scale. */
export function containerWidthToScale(widthPx: number, range: DisplayScaleRange = DEFAULT_SCALE_RANGE): number {
  const span = range.maxWidth - range.minWidth;
  return !Number.isFinite(widthPx) || span <= 0 ? 0 : Number(clamp01((widthPx - range.minWidth) / span).toFixed(4));
}

/** Generates evenly spaced `0 -> 1` scale/width samples. */
export function sampleContinuousScaleSteps(steps = 11, range: DisplayScaleRange = DEFAULT_SCALE_RANGE): ReadonlyArray<DisplayScaleSample> {
  const n = Math.max(2, Math.floor(steps));
  return Object.freeze(Array.from({ length: n }, (_, i) => {
    const scale = Number((i / (n - 1)).toFixed(4));
    return Object.freeze({ scale, width: scaleToContainerWidth(scale, range) });
  }));
}

/** Parses `?layout=<mode|auto>` from URL search string. */
export function parseLayoutQueryOverride(search: string | null | undefined): DisplayLayoutMode | 'auto' | null {
  if (!search) return null;
  const raw = new URLSearchParams(search).get('layout')?.trim().toLowerCase() ?? '';
  return raw === 'auto' ? 'auto' : (isMode(raw) ? raw : null);
}

/** Parses clamped `?layoutScale=<0..1>` from URL search string. */
export function parseLayoutScaleQuery(search: string | null | undefined): number | null {
  if (!search) return null;
  const raw = new URLSearchParams(search).get('layoutScale');
  const num = raw && raw.trim() ? Number(raw) : Number.NaN;
  return Number.isFinite(num) ? Number(clamp01(num).toFixed(4)) : null;
}

/** Parses explicit `?layoutW=<px>&layoutH=<px>` dimensions from URL search string. */
export function parseLayoutDimensionsQuery(search: string | null | undefined): ContainerDimensions | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const w = Number(params.get('layoutW') ?? '');
  const h = Number(params.get('layoutH') ?? '');
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 160 || h < 160) return null;
  return Object.freeze({ width: Math.round(w), height: Math.round(h) });
}

function autoMode(d: DisplayDeviceInput, w: number, h: number): DisplayLayoutMode {
  if (isTv(d)) return w >= 1280 ? 'tv-10ft' : 'tv-compact';
  if (h > 0 && h < 520 && w < 900) return 'mobile-landscape';
  return w < 640 ? 'mobile-compact' : w < 1024 ? 'tablet-split' : w < 1440 ? 'desktop-standard' : 'desktop-wide';
}

function build(
  mode: DisplayLayoutMode, w: number, h: number, strictBinding: boolean,
  overrideSource: DisplayOverrideSource, scale01: number,
): ResolvedDisplayLayout {
  const p = DISPLAY_LAYOUT_MATRIX[mode];
  return Object.freeze({
    ...p,
    gridColumns: mode === 'tv-10ft' && w >= 1920 ? 5 : p.gridColumns,
    heroDensity: h > 0 && h < 520 ? 'compact' : p.heroDensity,
    strictBinding, isOverridden: overrideSource !== 'none', overrideSource,
    containerWidth: w, containerHeight: h, scale01,
  });
}

/** Deterministically resolves `(DeviceContext, ContainerDimensions)` with optional `strictBinding` & overrides. */
export function resolveDisplayLayout(
  device: DisplayDeviceInput, dimensions: ContainerDimensions, override?: DisplayOverrideOptions,
): ResolvedDisplayLayout {
  const w = Math.max(0, Number.isFinite(dimensions.width) ? Math.round(dimensions.width) : 0);
  const h = Math.max(0, Number.isFinite(dimensions.height) ? Math.round(dimensions.height) : 0);
  const range = override?.scaleRange ?? DEFAULT_SCALE_RANGE;
  const s = containerWidthToScale(w, range);

  if (override?.strictBinding !== true) {
    if (isMode(override?.overrideMode)) return build(override.overrideMode, w, h, false, 'api', s);

    const od = override?.overrideDimensions;
    if (od && Number.isFinite(od.width) && Number.isFinite(od.height) && od.width > 0 && od.height > 0) {
      const ow = Math.round(od.width);
      const oh = Math.round(od.height);
      return build(autoMode(device, ow, oh), ow, oh, false, 'api', containerWidthToScale(ow, range));
    }

    if (typeof override?.overrideScale === 'number' && Number.isFinite(override.overrideScale)) {
      const sc = Number(clamp01(override.overrideScale).toFixed(4));
      const sw = scaleToContainerWidth(sc, range);
      return build(autoMode(device, sw, h), sw, h, false, 'scale', sc);
    }

    const qMode = parseLayoutQueryOverride(override?.querySearch);
    if (qMode && qMode !== 'auto') return build(qMode, w, h, false, 'query', s);

    const qDims = qMode === 'auto' ? null : parseLayoutDimensionsQuery(override?.querySearch);
    if (qDims) {
      return build(autoMode(device, qDims.width, qDims.height), qDims.width, qDims.height, false, 'query', containerWidthToScale(qDims.width, range));
    }

    const qScale = qMode === 'auto' ? null : parseLayoutScaleQuery(override?.querySearch);
    if (qScale !== null) {
      const sw = scaleToContainerWidth(qScale, range);
      return build(autoMode(device, sw, h), sw, h, false, 'query', qScale);
    }
  }

  return build(autoMode(device, w, h), w, h, override?.strictBinding ?? true, 'none', s);
}
