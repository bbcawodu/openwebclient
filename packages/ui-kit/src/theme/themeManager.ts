import { DEFAULT_THEME_ID, MIDNIGHT_CINEMA_THEME, THEME_PRESETS } from './presets.ts';
import type {
  ThemeChangeListener,
  ThemeDefinition,
  ThemeOverrides,
  ThemePresetId,
  ThemeTargetElementLike,
} from './types.ts';

const THEME_STYLE_ELEMENT_ID = 'sbc-active-theme-sheet';
const listeners = new Set<ThemeChangeListener>();
let activeTheme: ThemeDefinition = MIDNIGHT_CINEMA_THEME;

function isPresetId(value: string): value is ThemePresetId {
  return Object.prototype.hasOwnProperty.call(THEME_PRESETS, value);
}

/** Composes an immutable theme by merging granular slice overrides onto a base theme. */
export function composeTheme(
  base: ThemeDefinition,
  overrides: ThemeOverrides = {},
): ThemeDefinition {
  return Object.freeze({
    id: overrides.id ?? base.id,
    label: overrides.label ?? base.label,
    description: overrides.description ?? base.description,
    palette: Object.freeze({ ...base.palette, ...overrides.palette }),
    typography: Object.freeze({ ...base.typography, ...overrides.typography }),
    shape: Object.freeze({ ...base.shape, ...overrides.shape }),
    motion: Object.freeze({ ...base.motion, ...overrides.motion }),
    brand: Object.freeze({ ...base.brand, ...overrides.brand }),
  });
}

/** Resolves a built-in preset ID or full theme object plus optional granular overrides. */
export function resolveTheme(
  themeOrId: ThemePresetId | ThemeDefinition | string = DEFAULT_THEME_ID,
  overrides?: ThemeOverrides,
): ThemeDefinition {
  const base =
    typeof themeOrId === 'string'
      ? (isPresetId(themeOrId) ? THEME_PRESETS[themeOrId] : MIDNIGHT_CINEMA_THEME)
      : themeOrId;

  return overrides ? composeTheme(base, overrides) : base;
}

/** Maps a `ThemeDefinition` into CSS custom properties (`--sbc-*`) that pierce Shadow DOM. */
export function themeToCssVariables(theme: ThemeDefinition): Readonly<Record<string, string>> {
  const { palette: p, typography: t, shape: s, motion: m } = theme;

  return Object.freeze({
    '--sbc-canvas': p.canvas,
    '--sbc-canvas-gradient': p.canvasGradient,
    '--sbc-surface': p.surface,
    '--sbc-surface-deep': p.surfaceDeep,
    '--sbc-surface-alt': p.surfaceAlt,
    '--sbc-surface-2': p.surfaceAlt,
    '--sbc-surface-elevated': p.surfaceElevated,
    '--sbc-surface-glass': p.surfaceGlass,
    '--sbc-border': p.border,
    '--sbc-border-strong': p.borderStrong,
    '--sbc-border-accent': p.borderAccent,
    '--sbc-text': p.text,
    '--sbc-text-secondary': p.textSecondary,
    '--sbc-text-muted': p.textMuted,
    '--sbc-primary': p.primary,
    '--sbc-primary-hover': p.primaryHover,
    '--sbc-on-primary': p.onPrimary,
    '--sbc-secondary': p.secondary,
    '--sbc-accent': p.accent,
    '--sbc-accent-soft': p.accentSoft,
    '--sbc-highlight': p.highlight,
    '--sbc-danger': p.danger,
    '--sbc-warn': p.warn,
    '--sbc-success': p.success,
    '--sbc-cta-gradient': p.ctaGradient,
    '--sbc-hero-gradient': p.heroGradient,
    '--sbc-brand-badge-gradient': p.brandBadgeGradient,
    '--sbc-focus-ring': p.borderAccent,
    '--sbc-focus-glow': p.focusGlow,
    '--sbc-font-display': t.fontDisplay,
    '--sbc-font-sans': t.fontSans,
    '--sbc-font-mono': t.fontMono,
    '--sbc-display-weight': t.displayWeight,
    '--sbc-display-tracking': t.displayTracking,
    '--sbc-eyebrow-tracking': t.eyebrowTracking,
    '--sbc-radius-sm': s.radiusSm,
    '--sbc-radius-md': s.radiusMd,
    '--sbc-radius-lg': s.radiusLg,
    '--sbc-radius-pill': s.radiusPill,
    '--sbc-border-width': s.borderWidth,
    '--sbc-card-shadow': s.cardShadow,
    '--sbc-card-hover-shadow': s.cardHoverShadow,
    '--sbc-hero-shadow': s.heroShadow,
    '--sbc-duration-fast': m.durationFast,
    '--sbc-duration-base': m.durationBase,
    '--sbc-duration-slow': m.durationSlow,
    '--sbc-ease-spring': m.easeSpring,
    '--sbc-ease-dramatic': m.easeDramatic,
    '--sbc-hover-lift': m.hoverLiftPx,
    '--sbc-hover-scale': m.hoverScale,
  });
}

/** Renders a complete CSS stylesheet block (`:root` variables + motion keyframes + reduced-motion guard). */
export function renderThemeStyleSheet(theme: ThemeDefinition = activeTheme): string {
  const vars = themeToCssVariables(theme);
  const declarations = Object.entries(vars)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n');

  return `:root {\n  color-scheme: dark;\n${declarations}\n}
@keyframes sbc-fade-up {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes sbc-aura-pulse {
  0%, 100% { filter: saturate(1) brightness(1); }
  50% { filter: saturate(1.16) brightness(1.06); }
}
@keyframes sbc-shimmer {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}
@media (prefers-reduced-motion: reduce) {
  :root {
    --sbc-duration-fast: 1ms;
    --sbc-duration-base: 1ms;
    --sbc-duration-slow: 1ms;
    --sbc-hover-lift: 0px;
    --sbc-hover-scale: 1;
  }
}`;
}

function injectThemeStyleSheet(
  doc: ThemeTargetElementLike['ownerDocument'],
  css: string,
): void {
  if (!doc?.createElement || !doc.head?.appendChild) return;

  const existing = doc.getElementById?.(THEME_STYLE_ELEMENT_ID) ?? null;
  if (existing) {
    existing.textContent = css;
    return;
  }

  const created = doc.createElement('style');
  created.id = THEME_STYLE_ELEMENT_ID;
  created.textContent = css;
  const append = doc.head.appendChild as (node: unknown) => unknown;
  append.call(doc.head, created);
}

/** Applies a theme preset and optional granular overrides to a target root element (default `:root`). */
export function applyTheme(
  themeOrId: ThemePresetId | ThemeDefinition | string = DEFAULT_THEME_ID,
  overrides?: ThemeOverrides,
  targetRoot?: ThemeTargetElementLike | null,
): ThemeDefinition {
  const resolved = resolveTheme(themeOrId, overrides);
  activeTheme = resolved;

  const root =
    targetRoot !== undefined
      ? targetRoot
      : (typeof document !== 'undefined' ? document.documentElement : null);

  if (root) {
    const vars = themeToCssVariables(resolved);
    for (const [key, value] of Object.entries(vars)) {
      root.style?.setProperty?.(key, value);
    }

    root.setAttribute?.('data-sbc-theme', resolved.id);
    root.setAttribute?.('data-sbc-motif', resolved.brand.accentMotif);

    const doc = root.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
    injectThemeStyleSheet(doc, renderThemeStyleSheet(resolved));
  }

  for (const listener of listeners) {
    listener(resolved);
  }

  return resolved;
}

/** Returns the currently active `ThemeDefinition`. */
export function getActiveTheme(): ThemeDefinition {
  return activeTheme;
}

/** Lists all built-in theme presets in display order for theme-picker controls. */
export function listThemePresets(): ReadonlyArray<ThemeDefinition> {
  return Object.freeze(Object.values(THEME_PRESETS));
}

/** Subscribes to live runtime theme or brand updates and returns an unsubscribe handle. */
export function subscribeTheme(listener: ThemeChangeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Resets active theme state and subscribers for deterministic unit tests. */
export function resetThemeManager(): void {
  listeners.clear();
  activeTheme = MIDNIGHT_CINEMA_THEME;
}
