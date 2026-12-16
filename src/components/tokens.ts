import { GOLDEN_WIND_THEME, themeToCssVariables } from './theme/index.ts';

/**
 * Canonical CSS custom-property design tokens for all `sbc-*` Web Components.
 * Consuming applications can override any `--sbc-*` custom property on `:root`
 * or call `applyTheme(...)` to re-theme colors, motion, shape, and brand surfaces live.
 */
export const SBC_DESIGN_TOKENS = Object.freeze({
  canvas: 'var(--sbc-canvas, #0b0617)',
  canvasGradient: `var(--sbc-canvas-gradient, ${GOLDEN_WIND_THEME.palette.canvasGradient})`,
  surface: 'var(--sbc-surface, #170d30)',
  surfaceDeep: 'var(--sbc-surface-deep, #090414)',
  surfaceAlt: 'var(--sbc-surface-alt, #241447)',
  surfaceElevated: 'var(--sbc-surface-elevated, #2c1756)',
  surfaceGlass: 'var(--sbc-surface-glass, rgba(23, 13, 48, 0.78))',
  border: 'var(--sbc-border, rgba(255, 212, 71, 0.26))',
  borderStrong: 'var(--sbc-border-strong, rgba(255, 42, 133, 0.52))',
  borderAccent: 'var(--sbc-border-accent, #ffd447)',
  text: 'var(--sbc-text, #fff9ec)',
  textSecondary: 'var(--sbc-text-secondary, #f3d9ff)',
  textMuted: 'var(--sbc-text-muted, #c5a8e6)',
  primary: 'var(--sbc-primary, #ffd447)',
  primaryHover: 'var(--sbc-primary-hover, #ffe680)',
  onPrimary: 'var(--sbc-on-primary, #1a0a2e)',
  secondary: 'var(--sbc-secondary, #ff2a85)',
  accent: 'var(--sbc-accent, #ff2a85)',
  accentSoft: 'var(--sbc-accent-soft, #ff85c0)',
  highlight: 'var(--sbc-highlight, #00e5ff)',
  danger: 'var(--sbc-danger, #ff3b5c)',
  warn: 'var(--sbc-warn, #ffb703)',
  success: 'var(--sbc-success, #2ee6a6)',
  ctaGradient: `var(--sbc-cta-gradient, ${GOLDEN_WIND_THEME.palette.ctaGradient})`,
  heroGradient: `var(--sbc-hero-gradient, ${GOLDEN_WIND_THEME.palette.heroGradient})`,
  brandBadgeGradient: `var(--sbc-brand-badge-gradient, ${GOLDEN_WIND_THEME.palette.brandBadgeGradient})`,
  focusGlow: `var(--sbc-focus-glow, ${GOLDEN_WIND_THEME.palette.focusGlow})`,
  fontDisplay: `var(--sbc-font-display, ${GOLDEN_WIND_THEME.typography.fontDisplay})`,
  fontSans: `var(--sbc-font-sans, ${GOLDEN_WIND_THEME.typography.fontSans})`,
  fontMono: `var(--sbc-font-mono, ${GOLDEN_WIND_THEME.typography.fontMono})`,
  radiusSm: 'var(--sbc-radius-sm, 8px)',
  radiusMd: 'var(--sbc-radius-md, 14px)',
  radiusLg: 'var(--sbc-radius-lg, 20px)',
  radiusPill: 'var(--sbc-radius-pill, 999px)',
  durationFast: 'var(--sbc-duration-fast, 140ms)',
  durationBase: 'var(--sbc-duration-base, 240ms)',
  durationSlow: 'var(--sbc-duration-slow, 420ms)',
  easeSpring: 'var(--sbc-ease-spring, cubic-bezier(0.22, 1, 0.36, 1))',
});

/** Renders a `:host` custom-property fallback block backed by the Golden Wind default palette. */
export function renderDesignTokenCssBlock(): string {
  const vars = themeToCssVariables(GOLDEN_WIND_THEME);
  const declarations = Object.entries(vars)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n');

  return `:host {\n${declarations}\n}`;
}
