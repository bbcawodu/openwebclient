import { GOLDEN_WIND_THEME } from './goldenWindPreset.ts';
import type { ThemeDefinition, ThemePresetId } from './types.ts';

/** High-energy tangerine and midnight-indigo theme modeled on modern anime streamers. */
export const SOLAR_ANIME_THEME: ThemeDefinition = Object.freeze({
  ...GOLDEN_WIND_THEME,
  id: 'solar-anime',
  label: 'Solar Anime',
  description: 'Vibrant anime-orange primary actions over crisp deep-obsidian cinema surfaces.',
  palette: Object.freeze({
    ...GOLDEN_WIND_THEME.palette,
    canvas: '#0b0b12',
    canvasGradient:
      'radial-gradient(circle at 86% 10%, rgba(255, 107, 0, 0.22), transparent 42%), radial-gradient(circle at 12% 84%, rgba(255, 183, 3, 0.14), transparent 44%), linear-gradient(160deg, #09090f 0%, #141320 60%, #1b1729 100%)',
    surface: '#161622',
    surfaceDeep: '#09090f',
    surfaceAlt: '#222133',
    surfaceElevated: '#2a283f',
    surfaceGlass: 'rgba(22, 22, 34, 0.82)',
    border: 'rgba(255, 107, 0, 0.28)',
    borderStrong: 'rgba(255, 107, 0, 0.55)',
    borderAccent: '#ff6b00',
    text: '#ffffff',
    textSecondary: '#e4e4f0',
    textMuted: '#a6a4bd',
    primary: '#ff6b00',
    primaryHover: '#ff8829',
    onPrimary: '#100c08',
    secondary: '#ffb703',
    accent: '#ff6b00',
    accentSoft: '#ffb366',
    highlight: '#2dd4bf',
    ctaGradient: 'linear-gradient(110deg, #ff6b00 0%, #ff9500 100%)',
    heroGradient:
      'radial-gradient(circle at 82% 24%, rgba(255, 107, 0, 0.36), transparent 46%), radial-gradient(circle at 52% 86%, rgba(255, 183, 3, 0.22), transparent 50%), linear-gradient(120deg, #101018 0%, #24191e 56%, #331e19 100%)',
    brandBadgeGradient: 'linear-gradient(135deg, #ff6b00 0%, #ffb703 100%)',
    focusGlow: '0 0 0 3px rgba(255, 107, 0, 0.48), 0 0 22px rgba(255, 183, 3, 0.35)',
  }),
  shape: Object.freeze({
    ...GOLDEN_WIND_THEME.shape,
    cardHoverShadow: '0 20px 40px rgba(255, 107, 0, 0.26), 0 0 20px rgba(255, 183, 3, 0.2)',
    heroShadow: '0 24px 56px rgba(0, 0, 0, 0.72), 0 0 32px rgba(255, 107, 0, 0.16)',
  }),
  brand: Object.freeze({
    ...GOLDEN_WIND_THEME.brand,
    tagline: 'Solar Anime Edition',
    badgeText: 'SIMULCAST',
    logoMark: '◆',
    accentMotif: 'cinema-glow',
  }),
});

/** Prestige neutral near-black cinema theme with hairline inner rims and a restrained crimson accent. */
export const MIDNIGHT_CINEMA_THEME: ThemeDefinition = Object.freeze({
  ...GOLDEN_WIND_THEME,
  id: 'midnight-cinema',
  label: 'Midnight Cinema',
  description: 'Neutral near-black theater canvas with hairline inner rims and a single restrained crimson accent.',
  palette: Object.freeze({
    ...GOLDEN_WIND_THEME.palette,
    canvas: '#0b0c10',
    canvasGradient:
      'radial-gradient(ellipse 80% 42% at 50% -10%, rgba(229, 9, 20, 0.11), transparent 64%), linear-gradient(180deg, #0b0c10 0%, #0e1017 100%)',
    surface: '#14161d',
    surfaceDeep: '#08090d',
    surfaceAlt: '#1b1e28',
    surfaceElevated: '#232734',
    surfaceGlass: 'rgba(11, 12, 16, 0.8)',
    border: 'rgba(255, 255, 255, 0.08)',
    borderStrong: 'rgba(255, 255, 255, 0.18)',
    borderAccent: '#ffffff',
    text: '#f5f7fa',
    textSecondary: '#cbd2dc',
    textMuted: '#8b93a4',
    primary: '#e50914',
    primaryHover: '#ff2330',
    onPrimary: '#ffffff',
    secondary: '#f5f7fa',
    accent: '#e50914',
    accentSoft: '#fda4af',
    highlight: '#e2e8f0',
    ctaGradient: 'linear-gradient(180deg, #e50914 0%, #c80710 100%)',
    heroGradient:
      'radial-gradient(circle at 76% 24%, rgba(229, 9, 20, 0.22), transparent 52%), linear-gradient(125deg, #0b0c10 0%, #141722 55%, #1d151b 100%)',
    brandBadgeGradient: 'linear-gradient(135deg, #e50914 0%, #b91c1c 100%)',
    focusGlow: '0 0 0 2px rgba(255, 255, 255, 0.92), 0 0 18px rgba(255, 255, 255, 0.18)',
    cardArtworkGradients: Object.freeze([
      'linear-gradient(135deg, #131620 0%, #242b3d 55%, #341a22 100%)',
      'linear-gradient(135deg, #10151c 0%, #1c2838 55%, #27374d 100%)',
      'linear-gradient(135deg, #18141c 0%, #2b2135 55%, #3a232b 100%)',
      'linear-gradient(135deg, #121716 0%, #1d2d29 55%, #2c3e35 100%)',
      'linear-gradient(135deg, #1b1714 0%, #332920 55%, #473222 100%)',
      'linear-gradient(135deg, #13141c 0%, #202334 55%, #2c2d42 100%)',
    ]),
  }),
  typography: Object.freeze({
    fontDisplay: '"SF Pro Display", "Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
    fontSans: '"SF Pro Text", "Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
    fontMono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    displayWeight: '800',
    displayTracking: '-0.03em',
    eyebrowTracking: '0.12em',
  }),
  shape: Object.freeze({
    radiusSm: '6px',
    radiusMd: '10px',
    radiusLg: '14px',
    radiusPill: '999px',
    borderWidth: '1px',
    cardShadow: '0 10px 28px rgba(0, 0, 0, 0.52)',
    cardHoverShadow: '0 20px 44px rgba(0, 0, 0, 0.78), 0 0 0 1px rgba(255, 255, 255, 0.18)',
    heroShadow: '0 24px 64px rgba(0, 0, 0, 0.72)',
  }),
  motion: Object.freeze({
    durationFast: '140ms',
    durationBase: '220ms',
    durationSlow: '380ms',
    easeSpring: 'cubic-bezier(0.22, 1, 0.36, 1)',
    easeDramatic: 'cubic-bezier(0.16, 1, 0.3, 1)',
    hoverLiftPx: '-4px',
    hoverScale: '1.05',
  }),
  brand: Object.freeze({
    appName: 'OpenClient',
    tagline: 'Cinema',
    badgeText: 'FEATURED',
    logoMark: 'OC',
    playCtaLabel: 'Play',
    accentMotif: 'cinema-glow',
  }),
});

/** Calm dark-slate baseline preserved for low-contrast reference comparison. */
export const OBSIDIAN_SKY_THEME: ThemeDefinition = Object.freeze({
  ...GOLDEN_WIND_THEME,
  id: 'obsidian-sky',
  label: 'Obsidian Sky',
  description: 'Minimal cool-slate baseline with sky-blue highlights.',
  palette: Object.freeze({
    ...GOLDEN_WIND_THEME.palette,
    canvas: '#060911',
    canvasGradient: 'linear-gradient(160deg, #060911 0%, #0b1120 100%)',
    surface: '#0f172a',
    surfaceDeep: '#020617',
    surfaceAlt: '#1e293b',
    surfaceElevated: '#263449',
    surfaceGlass: 'rgba(15, 23, 42, 0.82)',
    border: 'rgba(148, 163, 184, 0.2)',
    borderStrong: '#475569',
    borderAccent: '#38bdf8',
    text: '#f8fafc',
    textSecondary: '#cbd5e1',
    textMuted: '#94a3b8',
    primary: '#38bdf8',
    primaryHover: '#7dd3fc',
    onPrimary: '#082f49',
    secondary: '#6366f1',
    accent: '#38bdf8',
    accentSoft: '#bae6fd',
    highlight: '#38bdf8',
    ctaGradient: 'linear-gradient(110deg, #38bdf8 0%, #2563eb 100%)',
    heroGradient:
      'radial-gradient(circle at 82% 24%, rgba(56, 189, 248, 0.28), transparent 46%), linear-gradient(115deg, #090d16 0%, #111b31 58%, #172546 100%)',
    brandBadgeGradient: 'linear-gradient(135deg, #38bdf8 0%, #6366f1 100%)',
    focusGlow: '0 0 0 3px rgba(56, 189, 248, 0.45)',
  }),
  shape: Object.freeze({
    ...GOLDEN_WIND_THEME.shape,
    cardHoverShadow: '0 14px 28px rgba(2, 6, 23, 0.65)',
    heroShadow: '0 20px 45px rgba(2, 6, 23, 0.55)',
  }),
  brand: Object.freeze({
    ...GOLDEN_WIND_THEME.brand,
    tagline: 'Reference Baseline',
    badgeText: 'REFERENCE',
    logoMark: '●',
    accentMotif: 'minimal',
  }),
});

/** Default active preset identifier applied across OpenClient browser and TV apps. */
export const DEFAULT_THEME_ID: ThemePresetId = 'midnight-cinema';

/** Immutable lookup registry mapping built-in preset identifiers to theme definitions. */
export const THEME_PRESETS: Readonly<Record<ThemePresetId, ThemeDefinition>> = Object.freeze({
  'midnight-cinema': MIDNIGHT_CINEMA_THEME,
  'solar-anime': SOLAR_ANIME_THEME,
  'golden-wind': GOLDEN_WIND_THEME,
  'obsidian-sky': OBSIDIAN_SKY_THEME,
});

export { GOLDEN_WIND_THEME };
