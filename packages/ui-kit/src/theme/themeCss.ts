import { SBC_LIGHT_THEME_CSS } from './displayTheme.ts';
import type { ThemeDefinition, ThemeTargetElementLike } from './types.ts';

const THEME_STYLE_ELEMENT_ID = 'sbc-active-theme-sheet';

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
    '--sbc-border-hover': 'rgba(255, 255, 255, 0.3)',
    '--sbc-border-accent': p.borderAccent,
    '--sbc-tint-subtle': 'rgba(255, 255, 255, 0.05)',
    '--sbc-tint-hover': 'rgba(255, 255, 255, 0.14)',
    '--sbc-track-bg': 'rgba(255, 255, 255, 0.16)',
    '--sbc-scrollbar-thumb': 'rgba(255, 255, 255, 0.18)',
    '--sbc-hud-surface': 'rgba(20, 23, 32, 0.72)',
    '--sbc-hud-hover': 'rgba(255, 255, 255, 0.16)',
    '--sbc-hud-border': 'rgba(255, 255, 255, 0.14)',
    '--sbc-hud-border-strong': 'rgba(255, 255, 255, 0.32)',
    '--sbc-hud-track': 'rgba(255, 255, 255, 0.26)',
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

/** Renders a complete CSS stylesheet block (`:root` variables, light overrides, keyframes, reduced motion). */
export function buildThemeStyleSheet(theme: ThemeDefinition): string {
  const vars = themeToCssVariables(theme);
  const declarations = Object.entries(vars)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n');

  return `:root {\n  color-scheme: dark;\n${declarations}\n}\n${SBC_LIGHT_THEME_CSS}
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

/** Injects or updates the active `:root` theme stylesheet inside a document `<head>`. */
export function injectThemeStyleSheet(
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
