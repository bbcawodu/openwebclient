/** Canonical responsive layout mode derived from `(DeviceContext, ContainerDimensions)`. */
export type DisplayLayoutMode =
  | 'mobile-compact'
  | 'mobile-landscape'
  | 'tablet-split'
  | 'desktop-standard'
  | 'desktop-wide'
  | 'tv-compact'
  | 'tv-10ft';

/** Adaptive navigation chrome pattern paired with each Display Matrix mode. */
export type DisplayNavChrome = 'bottom-bar' | 'top-bar-drawer' | 'top-bar' | 'collapsed-rail';

/** Visual spacing density applied across surfaces and rails. */
export type DisplayDensity = 'compact' | 'comfortable' | 'spacious';

/** Hero vertical proportion density clamped automatically on short viewports. */
export type DisplayHeroDensity = 'compact' | 'standard' | 'cinema';

/** Structural orientation hint for diagrams and multi-stage visualizers. */
export type DisplayDiagramMode = 'stacked' | 'horizontal';

/** Provenance of the active layout override when `strictBinding` is unlocked. */
export type DisplayOverrideSource = 'api' | 'scale' | 'query' | 'none';

/** Minimal device capability slice consumed by the Display Matrix resolver. */
export interface DisplayDeviceInput {
  readonly targetId?: string;
  readonly clientClass?: string;
  readonly supportsPointer?: boolean;
  readonly supportsTouch?: boolean;
  readonly supportsGamepad?: boolean;
  readonly inputMode?: string;
}

/** Observed width and height (in CSS pixels) of the layout container. */
export interface ContainerDimensions {
  readonly width: number;
  readonly height: number;
}

/** Continuous width endpoints mapped from normalized `0 -> 1` dogfooding scale values. */
export interface DisplayScaleRange {
  readonly minWidth: number;
  readonly maxWidth: number;
}

/** Discrete sample point produced by `sampleContinuousScaleSteps`. */
export interface DisplayScaleSample {
  readonly scale: number;
  readonly width: number;
}

/** Optional override and `strictBinding` feature-flag controls for layout resolution. */
export interface DisplayOverrideOptions {
  readonly strictBinding?: boolean;
  readonly overrideMode?: DisplayLayoutMode | null;
  readonly overrideScale?: number | null;
  readonly overrideDimensions?: ContainerDimensions | null;
  readonly querySearch?: string;
  readonly scaleRange?: DisplayScaleRange;
}

/** Static baseline profile entry for a single Display Matrix mode. */
export interface DisplayLayoutPreset {
  readonly mode: DisplayLayoutMode;
  readonly navChrome: DisplayNavChrome;
  readonly gridColumns: number;
  readonly density: DisplayDensity;
  readonly heroDensity: DisplayHeroDensity;
  readonly diagramMode: DisplayDiagramMode;
  readonly minHitTargetPx: number;
}

/** Fully resolved container-aware layout contract stamped onto a shell container. */
export interface ResolvedDisplayLayout extends DisplayLayoutPreset {
  readonly strictBinding: boolean;
  readonly isOverridden: boolean;
  readonly overrideSource: DisplayOverrideSource;
  readonly containerWidth: number;
  readonly containerHeight: number;
  readonly scale01: number;
}
