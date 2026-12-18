import {
  resolveDisplayLayout, type ContainerDimensions, type DisplayDeviceInput,
  type DisplayLayoutMode, type DisplayOverrideOptions, type ResolvedDisplayLayout,
} from './displayMatrix.ts';

/** Minimal DOM container contract observed and stamped by `bindContainerDisplayMatrix`. */
export interface ContainerLayoutTarget {
  readonly clientWidth?: number;
  readonly clientHeight?: number;
  getBoundingClientRect?: () => { readonly width: number; readonly height: number };
  setAttribute?: (name: string, value: string) => void;
  style?: { setProperty?: (name: string, value: string) => void };
}

/** Options accepted by `bindContainerDisplayMatrix`. */
export interface ContainerDisplayMatrixOptions extends DisplayOverrideOptions {
  readonly onChange?: (layout: ResolvedDisplayLayout) => void;
}

/** Live Display Matrix controller returned by `bindContainerDisplayMatrix`. */
export interface ContainerDisplayMatrixController {
  getLayout(): ResolvedDisplayLayout;
  setStrictBinding(enabled: boolean): ResolvedDisplayLayout;
  setOverrideMode(mode: DisplayLayoutMode | null): ResolvedDisplayLayout;
  setOverrideScale(scale01: number | null): ResolvedDisplayLayout;
  setOverrideDimensions(dimensions: ContainerDimensions | null): ResolvedDisplayLayout;
  setDeviceContext(device: DisplayDeviceInput): ResolvedDisplayLayout;
  refresh(): ResolvedDisplayLayout;
  disconnect(): void;
}

function readDims(el: ContainerLayoutTarget): ContainerDimensions {
  const r = el.getBoundingClientRect?.();
  if (r && (r.width > 0 || r.height > 0)) return { width: r.width, height: r.height };
  if ((el.clientWidth ?? 0) > 0 || (el.clientHeight ?? 0) > 0) return { width: el.clientWidth ?? 0, height: el.clientHeight ?? 0 };
  return typeof window !== 'undefined' ? { width: window.innerWidth || 1280, height: window.innerHeight || 720 } : { width: 1280, height: 720 };
}

function stamp(el: ContainerLayoutTarget, l: ResolvedDisplayLayout): void {
  const pairs: ReadonlyArray<readonly [string, string]> = [
    ['layout-mode', l.mode], ['nav-chrome', l.navChrome], ['density', l.density],
    ['hero-density', l.heroDensity], ['diagram-mode', l.diagramMode],
    ['layout-strict', String(l.strictBinding)], ['layout-override', String(l.isOverridden)],
    ['layout-scale', l.scale01.toFixed(2)],
  ];

  for (const [k, v] of pairs) el.setAttribute?.(`data-${k}`, v);
  el.style?.setProperty?.('--sbc-grid-cols', String(l.gridColumns));
  el.style?.setProperty?.('--sbc-min-hit-target', `${l.minHitTargetPx}px`);
}

function attachRO(el: ContainerLayoutTarget, cb: (d?: ContainerDimensions) => void): (() => void) | null {
  const ro: unknown = Reflect.get(globalThis, 'ResizeObserver');
  if (typeof ro !== 'function') return null;

  const inst: object = Reflect.construct(ro, [
    (es: ReadonlyArray<{ readonly contentRect?: ContainerDimensions }>) => {
      const r = es[0]?.contentRect;
      cb(r ? { width: r.width, height: r.height } : undefined);
    },
  ]);

  const obs: unknown = Reflect.get(inst, 'observe');
  const disc: unknown = Reflect.get(inst, 'disconnect');
  if (typeof obs !== 'function') return null;
  Reflect.apply(obs, inst, [el]);
  return () => { if (typeof disc === 'function') Reflect.apply(disc, inst, []); };
}

/** Observes a container via `ResizeObserver` (`window.resize` fallback) and stamps Display Matrix state. */
export function bindContainerDisplayMatrix(
  containerEl: ContainerLayoutTarget,
  deviceContext: DisplayDeviceInput | (() => DisplayDeviceInput),
  options: ContainerDisplayMatrixOptions = {},
): ContainerDisplayMatrixController {
  const initialDev = deviceContext;
  let dev = deviceContext;
  let strict = options.strictBinding;
  let mode: DisplayLayoutMode | null = options.overrideMode ?? null;
  let scale: number | null = options.overrideScale ?? null;
  let dimsOverride: ContainerDimensions | null = options.overrideDimensions ?? null;

  let dead = false;
  let prev = '';
  const q = options.querySearch ?? (typeof window !== 'undefined' ? window.location?.search ?? '' : '');

  const evalLayout = (emit: boolean, dims?: ContainerDimensions): ResolvedDisplayLayout => {
    const next = resolveDisplayLayout(typeof dev === 'function' ? dev() : dev, dims ?? readDims(containerEl), {
      strictBinding: strict, overrideMode: mode, overrideScale: scale, overrideDimensions: dimsOverride, querySearch: q, scaleRange: options.scaleRange,
    });

    stamp(containerEl, next);

    const sig = `${next.mode}|${next.navChrome}|${next.gridColumns}|${next.heroDensity}|${next.strictBinding}|${next.overrideSource}|${next.containerWidth}|${next.containerHeight}|${next.scale01}`;
    if (emit && sig !== prev) { prev = sig; options.onChange?.(next); } else prev = sig;
    return next;
  };

  let cur = evalLayout(false);
  const onResize = (d?: ContainerDimensions): void => { if (!dead) cur = evalLayout(true, d); };
  const onWin = (): void => onResize();
  const stop = attachRO(containerEl, onResize);

  if (!stop && typeof window !== 'undefined') window.addEventListener?.('resize', onWin);

  return {
    getLayout: () => cur,
    setStrictBinding: (on) => ((strict = Boolean(on)), on && ((mode = null), (scale = null), (dimsOverride = null), (dev = initialDev)), (cur = evalLayout(true))),
    setOverrideMode: (m) => ((mode = m), m !== null && ((scale = null), (dimsOverride = null), (strict = false)), (cur = evalLayout(true))),
    setOverrideScale: (s) => ((scale = s), (dev = initialDev), s !== null && ((mode = null), (dimsOverride = null), (strict = false)), (cur = evalLayout(true))),
    setOverrideDimensions: (d) => ((dimsOverride = d), d !== null && ((mode = null), (scale = null), (strict = false)), (cur = evalLayout(true))),
    setDeviceContext: (d) => ((dev = d), (cur = evalLayout(true))),
    refresh: () => (cur = evalLayout(true)),
    disconnect: () => {
      if (dead) return;
      dead = true;
      stop?.();
      if (!stop && typeof window !== 'undefined') window.removeEventListener?.('resize', onWin);
    },
  };
}
