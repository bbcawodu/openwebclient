/** Built-in theme preset identifiers supported by the granular styling layer. */
export type ThemePresetId =
  | 'golden-wind'
  | 'solar-anime'
  | 'midnight-cinema'
  | 'obsidian-sky';

/** Visual motif style governing subtle decorative accents and surface sheen. */
export type BrandAccentMotif = 'baroque-gold' | 'cinema-glow' | 'minimal';

/** Granular color, surface, border, and gradient tokens swappable at runtime. */
export interface ThemePalette {
  readonly canvas: string;
  readonly canvasGradient: string;
  readonly surface: string;
  readonly surfaceDeep: string;
  readonly surfaceAlt: string;
  readonly surfaceElevated: string;
  readonly surfaceGlass: string;
  readonly border: string;
  readonly borderStrong: string;
  readonly borderAccent: string;
  readonly text: string;
  readonly textSecondary: string;
  readonly textMuted: string;
  readonly primary: string;
  readonly primaryHover: string;
  readonly onPrimary: string;
  readonly secondary: string;
  readonly accent: string;
  readonly accentSoft: string;
  readonly highlight: string;
  readonly danger: string;
  readonly warn: string;
  readonly success: string;
  readonly ctaGradient: string;
  readonly heroGradient: string;
  readonly brandBadgeGradient: string;
  readonly focusGlow: string;
  readonly cardArtworkGradients: ReadonlyArray<string>;
}

/** Granular typography stacks and display hierarchy tokens. */
export interface ThemeTypography {
  readonly fontDisplay: string;
  readonly fontSans: string;
  readonly fontMono: string;
  readonly displayWeight: string;
  readonly displayTracking: string;
  readonly eyebrowTracking: string;
}

/** Granular corner geometry, elevation shadows, and focus-ring dimensions. */
export interface ThemeShape {
  readonly radiusSm: string;
  readonly radiusMd: string;
  readonly radiusLg: string;
  readonly radiusPill: string;
  readonly borderWidth: string;
  readonly cardShadow: string;
  readonly cardHoverShadow: string;
  readonly heroShadow: string;
}

/** Motion choreography tokens automatically damped under `prefers-reduced-motion`. */
export interface ThemeMotion {
  readonly durationFast: string;
  readonly durationBase: string;
  readonly durationSlow: string;
  readonly easeSpring: string;
  readonly easeDramatic: string;
  readonly hoverLiftPx: string;
  readonly hoverScale: string;
}

/** White-label branding copy and visual emblem overrides applied across shells and nav bars. */
export interface ThemeBrand {
  readonly appName: string;
  readonly tagline: string;
  readonly badgeText: string;
  readonly logoMark: string;
  readonly playCtaLabel: string;
  readonly accentMotif: BrandAccentMotif;
}

/** Complete immutable theme specification composed of five independent swappable slices. */
export interface ThemeDefinition {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly palette: ThemePalette;
  readonly typography: ThemeTypography;
  readonly shape: ThemeShape;
  readonly motion: ThemeMotion;
  readonly brand: ThemeBrand;
}

/** Partial deep-override contract allowing callers to customize any single token slice. */
export interface ThemeOverrides {
  readonly id?: string;
  readonly label?: string;
  readonly description?: string;
  readonly palette?: Partial<ThemePalette>;
  readonly typography?: Partial<ThemeTypography>;
  readonly shape?: Partial<ThemeShape>;
  readonly motion?: Partial<ThemeMotion>;
  readonly brand?: Partial<ThemeBrand>;
}

/** Minimal style element contract used by `applyTheme` to inject or update `:root` CSS. */
export interface ThemeStyleElementLike {
  id: string;
  textContent: string | null;
}

/** Minimal document contract accepted by `applyTheme` for SSR- and test-safe style injection. */
export interface ThemeDocumentLike {
  getElementById?: (id: string) => ThemeStyleElementLike | null;
  createElement?: (tag: 'style') => ThemeStyleElementLike;
  readonly head?: { appendChild?: (node: never) => unknown } | null;
}

/** Minimal style target accepted by `applyTheme` so theme application stays SSR- and test-safe. */
export interface ThemeTargetElementLike {
  readonly style?: {
    setProperty?: (name: string, value: string) => void;
    removeProperty?: (name: string) => void;
  };
  getAttribute?: (name: string) => string | null;
  setAttribute?: (name: string, value: string) => void;
  readonly ownerDocument?: ThemeDocumentLike | null;
}

/** Callback invoked whenever the active theme or brand slice changes at runtime. */
export type ThemeChangeListener = (theme: ThemeDefinition) => void;
