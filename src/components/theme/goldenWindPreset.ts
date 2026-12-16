import type { ThemeDefinition } from './types.ts';

/**
 * Vibrant Italian-baroque & anime pop-art theme inspired by *JoJo's Bizarre Adventure:
 * Part 5 — Golden Wind (Vento Aureo)*: deep velvet-plum canvas, metallic Gold Experience
 * highlights, electric Passione hot-magenta accents, and cobalt-cyan key lights.
 */
export const GOLDEN_WIND_THEME: ThemeDefinition = Object.freeze({
  id: 'golden-wind',
  label: 'Golden Wind',
  description:
    'Velvet-plum Italian baroque surfaces with metallic gold, Passione magenta, and cobalt-cyan energy.',
  palette: Object.freeze({
    canvas: '#0b0617',
    canvasGradient:
      'radial-gradient(circle at 12% 8%, rgba(255, 42, 133, 0.24), transparent 38%), radial-gradient(circle at 86% 12%, rgba(255, 212, 71, 0.2), transparent 40%), radial-gradient(circle at 75% 88%, rgba(0, 229, 255, 0.16), transparent 44%), linear-gradient(155deg, #090414 0%, #140a2b 52%, #1d0d3a 100%)',
    surface: '#170d30',
    surfaceDeep: '#090414',
    surfaceAlt: '#241447',
    surfaceElevated: '#2c1756',
    surfaceGlass: 'rgba(23, 13, 48, 0.78)',
    border: 'rgba(255, 212, 71, 0.26)',
    borderStrong: 'rgba(255, 42, 133, 0.52)',
    borderAccent: '#ffd447',
    text: '#fff9ec',
    textSecondary: '#f3d9ff',
    textMuted: '#c5a8e6',
    primary: '#ffd447',
    primaryHover: '#ffe680',
    onPrimary: '#1a0a2e',
    secondary: '#ff2a85',
    accent: '#ff2a85',
    accentSoft: '#ff85c0',
    highlight: '#00e5ff',
    danger: '#ff3b5c',
    warn: '#ffb703',
    success: '#2ee6a6',
    ctaGradient: 'linear-gradient(110deg, #ffd447 0%, #ffaa00 48%, #ff2a85 100%)',
    heroGradient:
      'radial-gradient(circle at 84% 20%, rgba(255, 212, 71, 0.38), transparent 42%), radial-gradient(circle at 62% 82%, rgba(255, 42, 133, 0.34), transparent 48%), radial-gradient(circle at 16% 14%, rgba(0, 229, 255, 0.22), transparent 42%), linear-gradient(120deg, #120626 0%, #2b0f52 52%, #4a1268 100%)',
    brandBadgeGradient: 'linear-gradient(135deg, #ffd447 0%, #ff2a85 62%, #00e5ff 100%)',
    focusGlow: '0 0 0 3px rgba(255, 212, 71, 0.5), 0 0 24px rgba(255, 42, 133, 0.45)',
    cardArtworkGradients: Object.freeze([
      'linear-gradient(135deg, #2b0a4d 0%, #ff2a85 52%, #ffd447 100%)',
      'linear-gradient(135deg, #091540 0%, #2979ff 50%, #00e5ff 100%)',
      'linear-gradient(135deg, #3b0764 0%, #9d4edd 48%, #ff4fa3 100%)',
      'linear-gradient(135deg, #431407 0%, #ff5400 50%, #ffd447 100%)',
      'linear-gradient(135deg, #0b2545 0%, #7b2cbf 50%, #00f5d4 100%)',
      'linear-gradient(135deg, #4a044e 0%, #e11d48 52%, #f59e0b 100%)',
    ]),
  }),
  typography: Object.freeze({
    fontDisplay: '"Trebuchet MS", "Avenir Next", "Segoe UI", system-ui, sans-serif',
    fontSans: '"Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif',
    fontMono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    displayWeight: '900',
    displayTracking: '-0.025em',
    eyebrowTracking: '0.1em',
  }),
  shape: Object.freeze({
    radiusSm: '8px',
    radiusMd: '14px',
    radiusLg: '20px',
    radiusPill: '999px',
    borderWidth: '2px',
    cardShadow: '0 14px 32px rgba(7, 2, 20, 0.62)',
    cardHoverShadow: '0 20px 44px rgba(255, 42, 133, 0.28), 0 0 26px rgba(255, 212, 71, 0.26)',
    heroShadow: '0 26px 64px rgba(8, 2, 24, 0.78), 0 0 42px rgba(255, 42, 133, 0.22)',
  }),
  motion: Object.freeze({
    durationFast: '140ms',
    durationBase: '240ms',
    durationSlow: '420ms',
    easeSpring: 'cubic-bezier(0.22, 1, 0.36, 1)',
    easeDramatic: 'cubic-bezier(0.16, 1, 0.3, 1)',
    hoverLiftPx: '-7px',
    hoverScale: '1.035',
  }),
  brand: Object.freeze({
    appName: 'OpenClient',
    tagline: 'Golden Wind Edition',
    badgeText: 'VENTO AUREO',
    logoMark: '✦',
    playCtaLabel: '▶ Play Now',
    accentMotif: 'baroque-gold',
  }),
});
