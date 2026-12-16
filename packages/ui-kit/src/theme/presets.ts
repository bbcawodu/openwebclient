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

/** Dramatic crimson and jet-black theme modeled on prestige cinema platforms. */
export const MIDNIGHT_CINEMA_THEME: ThemeDefinition = Object.freeze({
  ...GOLDEN_WIND_THEME,
  id: 'midnight-cinema',
  label: 'Midnight Cinema',
  description: 'Prestige jet-black theater canvas with luminous crimson accents and silver sheen.',
  palette: Object.freeze({
    ...GOLDEN_WIND_THEME.palette,
    canvas: '#08080b',
    canvasGradient:
      'radial-gradient(circle at 80% 14%, rgba(229, 9, 20, 0.24), transparent 42%), linear-gradient(165deg, #070709 0%, #121218 62%, #181318 100%)',
    surface: '#14141a',
    surfaceDeep: '#070709',
    surfaceAlt: '#1f1f29',
    surfaceElevated: '#282834',
    surfaceGlass: 'rgba(20, 20, 26, 0.84)',
    border: 'rgba(255, 255, 255, 0.14)',
    borderStrong: 'rgba(229, 9, 20, 0.55)',
    borderAccent: '#ff2e3b',
    text: '#ffffff',
    textSecondary: '#e5e7eb',
    textMuted: '#9ca3af',
    primary: '#e50914',
    primaryHover: '#ff2a36',
    onPrimary: '#ffffff',
    secondary: '#f8fafc',
    accent: '#ff2e3b',
    accentSoft: '#fda4af',
    highlight: '#fbbf24',
    ctaGradient: 'linear-gradient(110deg, #e50914 0%, #ff2e3b 100%)',
    heroGradient:
      'radial-gradient(circle at 82% 24%, rgba(229, 9, 20, 0.34), transparent 48%), linear-gradient(120deg, #0b0b0f 0%, #1d1016 58%, #2a1015 100%)',
    brandBadgeGradient: 'linear-gradient(135deg, #e50914 0%, #ff6b6b 100%)',
    focusGlow: '0 0 0 3px rgba(229, 9, 20, 0.52), 0 0 22px rgba(255, 46, 59, 0.35)',
  }),
  shape: Object.freeze({
    ...GOLDEN_WIND_THEME.shape,
    cardHoverShadow: '0 20px 42px rgba(0, 0, 0, 0.74), 0 0 20px rgba(229, 9, 20, 0.24)',
    heroShadow: '0 24px 56px rgba(0, 0, 0, 0.78)',
  }),
  brand: Object.freeze({
    ...GOLDEN_WIND_THEME.brand,
    tagline: 'Midnight Cinema',
    badgeText: 'PREMIERE',
    logoMark: '●',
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
export const DEFAULT_THEME_ID: ThemePresetId = 'golden-wind';

/** Immutable lookup registry mapping built-in preset identifiers to theme definitions. */
export const THEME_PRESETS: Readonly<Record<ThemePresetId, ThemeDefinition>> = Object.freeze({
  'golden-wind': GOLDEN_WIND_THEME,
  'solar-anime': SOLAR_ANIME_THEME,
  'midnight-cinema': MIDNIGHT_CINEMA_THEME,
  'obsidian-sky': OBSIDIAN_SKY_THEME,
});

export { GOLDEN_WIND_THEME };
