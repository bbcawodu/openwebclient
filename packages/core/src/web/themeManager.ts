export type BuiltInThemeId = 'midnight' | 'jellyfin-dark' | 'purple-haze' | 'high-contrast' | 'light';

/** User-configurable theme preset, layout density, backdrop opacity, home order, and custom CSS. */
export interface DisplayPreferences {
  themeId: BuiltInThemeId;
  density: 'comfortable' | 'compact';
  backdropOpacity: number;
  homeSections: ReadonlyArray<string>;
  customCss: string;
}

/** Built-in CSS custom-property palettes mapping each `BuiltInThemeId` to `--sbc-*` tokens. */
export const BUILT_IN_THEMES: Readonly<Record<BuiltInThemeId, Readonly<Record<string, string>>>> = Object.freeze({
  midnight: { '--sbc-surface': '#0f172a', '--sbc-surface-deep': '#020617', '--sbc-primary': '#2563eb', '--sbc-text': '#f8fafc' },
  'jellyfin-dark': { '--sbc-surface': '#101010', '--sbc-surface-deep': '#080808', '--sbc-primary': '#00a4dc', '--sbc-text': '#f5f5f5' },
  'purple-haze': { '--sbc-surface': '#1b1128', '--sbc-surface-deep': '#0f0818', '--sbc-primary': '#9333ea', '--sbc-text': '#faf5ff' },
  'high-contrast': { '--sbc-surface': '#000000', '--sbc-surface-deep': '#000000', '--sbc-primary': '#facc15', '--sbc-text': '#ffffff' },
  light: { '--sbc-surface': '#f8fafc', '--sbc-surface-deep': '#e2e8f0', '--sbc-primary': '#2563eb', '--sbc-text': '#0f172a' },
});

/** Display-preferences store and sanitized `:root` theme stylesheet generator. */
export interface ThemeManager {
  getPreferences(): DisplayPreferences;
  setTheme(themeId: BuiltInThemeId): DisplayPreferences;
  setCustomCss(css: string): DisplayPreferences;
  updatePreferences(patch: Partial<DisplayPreferences>): DisplayPreferences;
  renderThemeStyleBlock(): string;
}

/**
 * Jellyfin-parity display preferences, theme preset switcher, and scoped
 * Custom CSS manager projecting presets onto `--sbc-*` design tokens.
 */
export function createThemeManager(
  initial: Partial<DisplayPreferences> = {},
): ThemeManager {
  let prefs: DisplayPreferences = {
    themeId: initial.themeId ?? 'jellyfin-dark',
    density: initial.density ?? 'comfortable',
    backdropOpacity: initial.backdropOpacity ?? 0.35,
    homeSections: initial.homeSections ?? ['continue-watching', 'next-up', 'libraries', 'latest'],
    customCss: initial.customCss ?? '',
  };

  function sanitizeCss(css: string): string {
    return String(css || '').replace(/<\/style/gi, '').slice(0, 16_384);
  }

  function renderThemeStyleBlock(): string {
    const vars = BUILT_IN_THEMES[prefs.themeId] ?? BUILT_IN_THEMES['jellyfin-dark'];
    const varLines = Object.entries(vars)
      .map(([k, v]) => `  ${k}: ${v};`)
      .join('\n');
    const custom = sanitizeCss(prefs.customCss);
    return `:root {\n${varLines}\n  --sbc-backdrop-opacity: ${prefs.backdropOpacity};\n}\n${custom}`;
  }

  return Object.freeze({
    getPreferences: () => ({ ...prefs, homeSections: [...prefs.homeSections] }),
    setTheme(themeId: BuiltInThemeId) {
      if (themeId in BUILT_IN_THEMES) prefs = { ...prefs, themeId };
      return { ...prefs, homeSections: [...prefs.homeSections] };
    },
    setCustomCss(css: string) {
      prefs = { ...prefs, customCss: sanitizeCss(css) };
      return { ...prefs, homeSections: [...prefs.homeSections] };
    },
    updatePreferences(patch: Partial<DisplayPreferences>) {
      prefs = {
        ...prefs,
        ...patch,
        ...(patch.customCss !== undefined ? { customCss: sanitizeCss(patch.customCss) } : {}),
        ...(patch.backdropOpacity !== undefined
          ? { backdropOpacity: Math.max(0, Math.min(1, patch.backdropOpacity)) }
          : {}),
      };
      return { ...prefs, homeSections: [...prefs.homeSections] };
    },
    renderThemeStyleBlock,
  });
}
