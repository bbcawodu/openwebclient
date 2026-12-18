import { MIDNIGHT_CINEMA_THEME, themeToCssVariables } from './theme/index.ts';

/** Canonical CSS custom-property design tokens (`--sbc-*`) for all `sbc-*` Web Components. */
export const SBC_DESIGN_TOKENS = Object.freeze({
  canvas: 'var(--sbc-canvas, #0b0c10)',
  canvasGradient: `var(--sbc-canvas-gradient, ${MIDNIGHT_CINEMA_THEME.palette.canvasGradient})`,
  surface: 'var(--sbc-surface, #14161d)',
  surfaceDeep: 'var(--sbc-surface-deep, #08090d)',
  surfaceAlt: 'var(--sbc-surface-alt, #1b1e28)',
  surfaceElevated: 'var(--sbc-surface-elevated, #232734)',
  surfaceGlass: 'var(--sbc-surface-glass, rgba(11, 12, 16, 0.82))',
  border: 'var(--sbc-border, rgba(255, 255, 255, 0.08))',
  borderStrong: 'var(--sbc-border-strong, rgba(255, 255, 255, 0.18))',
  borderHover: 'var(--sbc-border-hover, rgba(255, 255, 255, 0.3))',
  borderAccent: 'var(--sbc-border-accent, #ffffff)',
  tintSubtle: 'var(--sbc-tint-subtle, rgba(255, 255, 255, 0.05))',
  tintHover: 'var(--sbc-tint-hover, rgba(255, 255, 255, 0.14))',
  trackBg: 'var(--sbc-track-bg, rgba(255, 255, 255, 0.16))',
  rim: 'var(--sbc-border, rgba(255, 255, 255, 0.08))',
  rimStrong: 'var(--sbc-border-strong, rgba(255, 255, 255, 0.18))',
  text: 'var(--sbc-text, #f5f7fa)',
  textSecondary: 'var(--sbc-text-secondary, #cbd2dc)',
  textMuted: 'var(--sbc-text-muted, #8b93a4)',
  primary: 'var(--sbc-primary, #e50914)',
  primaryHover: 'var(--sbc-primary-hover, #ff2330)',
  onPrimary: 'var(--sbc-on-primary, #ffffff)',
  secondary: 'var(--sbc-secondary, #f5f7fa)',
  accent: 'var(--sbc-accent, #e50914)',
  accentSoft: 'var(--sbc-accent-soft, #fda4af)',
  highlight: 'var(--sbc-highlight, #e2e8f0)',
  danger: 'var(--sbc-danger, #e50914)',
  warn: 'var(--sbc-warn, #f59e0b)',
  success: 'var(--sbc-success, #22c55e)',
  ctaGradient: `var(--sbc-cta-gradient, ${MIDNIGHT_CINEMA_THEME.palette.ctaGradient})`,
  heroGradient: `var(--sbc-hero-gradient, ${MIDNIGHT_CINEMA_THEME.palette.heroGradient})`,
  brandBadgeGradient: `var(--sbc-brand-badge-gradient, ${MIDNIGHT_CINEMA_THEME.palette.brandBadgeGradient})`,
  focusGlow: `var(--sbc-focus-glow, ${MIDNIGHT_CINEMA_THEME.palette.focusGlow})`,
  shadowElevated: `var(--sbc-hero-shadow, ${MIDNIGHT_CINEMA_THEME.shape.heroShadow})`,
  fontDisplay: `var(--sbc-font-display, ${MIDNIGHT_CINEMA_THEME.typography.fontDisplay})`,
  fontSans: `var(--sbc-font-sans, ${MIDNIGHT_CINEMA_THEME.typography.fontSans})`,
  fontMono: `var(--sbc-font-mono, ${MIDNIGHT_CINEMA_THEME.typography.fontMono})`,
  radiusSm: 'var(--sbc-radius-sm, 6px)',
  radiusMd: 'var(--sbc-radius-md, 10px)',
  radiusLg: 'var(--sbc-radius-lg, 14px)',
  radiusPill: 'var(--sbc-radius-pill, 999px)',
  durationFast: 'var(--sbc-duration-fast, 140ms)',
  durationBase: 'var(--sbc-duration-base, 220ms)',
  durationSlow: 'var(--sbc-duration-slow, 380ms)',
  easeSpring: 'var(--sbc-ease-spring, cubic-bezier(0.22, 1, 0.36, 1))',
  easeOut: 'var(--sbc-ease-dramatic, cubic-bezier(0.16, 1, 0.3, 1))',
  easeSnappy: 'var(--sbc-ease-snappy, cubic-bezier(0.2, 0, 0, 1))',
  specularTop: 'var(--sbc-specular-top, inset 0 1px 0 rgba(255, 255, 255, 0.08))',
  hitTargetMin: 'var(--sbc-hit-target-min, 40px)',
  zBase: 'var(--sbc-z-base, 0)',
  zRaised: 'var(--sbc-z-raised, 10)',
  zSticky: 'var(--sbc-z-sticky, 20)',
  zHud: 'var(--sbc-z-hud, 30)',
  zPopover: 'var(--sbc-z-popover, 40)',
  zModal: 'var(--sbc-z-modal, 50)',
  zToast: 'var(--sbc-z-toast, 60)',
  zDevtools: 'var(--sbc-z-devtools, 70)',
});

/**
 * Shared deep UI/UX CSS foundation inherited by all `sbc-*` components:
 * antialiased rendering, border-box discipline, fluid type balance, tabular numerals,
 * tactile press physics, dual-halo `:focus-visible`, dark scrollbars, skeleton shimmer,
 * forced-colors accessibility, and `prefers-reduced-motion` safety.
 */
export const SBC_INTERACTIVE_CSS =
  ':host{color-scheme:dark;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility;scrollbar-width:thin;scrollbar-color:var(--sbc-scrollbar-thumb,rgba(255,255,255,.18)) transparent}:host-context([data-theme="light"]),:host([data-theme="light"]){color-scheme:light;scrollbar-color:var(--sbc-scrollbar-thumb,rgba(15,23,42,.24)) transparent}*,*::before,*::after{box-sizing:border-box}@keyframes sbcShimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}h1,h2,h3{text-wrap:balance}p{text-wrap:pretty}[data-numeric],time{font-variant-numeric:tabular-nums}button,select,input,textarea,a{touch-action:manipulation}input[type="range"]{touch-action:pan-y}button,select{transition:transform 140ms var(--sbc-ease-spring,cubic-bezier(.22,1,.36,1)),background 140ms ease,border-color 140ms ease,box-shadow 140ms ease}button:active:not(:disabled){transform:scale(.975)}:focus:not(:focus-visible){outline:none}button:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible,a:focus-visible{outline:none;border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow,0 0 0 2px #fff,0 0 0 4.5px var(--sbc-primary,#e50914))}@media (forced-colors:active){button:focus-visible,select:focus-visible,input:focus-visible,a:focus-visible{outline:2px solid Highlight;outline-offset:2px}}@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important;scroll-behavior:auto!important}}';

/** Renders a `:host` custom-property fallback block backed by the Midnight Cinema default palette. */
export function renderDesignTokenCssBlock(): string {
  const vars = themeToCssVariables(MIDNIGHT_CINEMA_THEME);
  const declarations = Object.entries(vars)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n');

  return `:host {\n${declarations}\n}`;
}
