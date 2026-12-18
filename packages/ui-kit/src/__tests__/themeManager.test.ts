import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import {
  applyDeviceTargetPresentation,
  applyDisplayTheme,
  applyTheme,
  composeTheme,
  DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  DEFAULT_THEME_ID,
  DEVICE_TARGET_OPTIONS,
  formatDeviceCapabilitySummary,
  getActiveTheme,
  GOLDEN_WIND_THEME,
  LIGHT_THEME_CSS_VARIABLES,
  listThemePresets,
  MIDNIGHT_CINEMA_THEME,
  OBSIDIAN_SKY_THEME,
  renderThemeStyleSheet,
  resetThemeManager,
  resolveDeviceUiMode,
  resolveInitialTheme,
  resolveTheme,
  SBC_LIGHT_THEME_CSS,
  SOLAR_ANIME_THEME,
  subscribeTheme,
  themeToCssVariables,
  toggleTheme,
} from '../theme/index.ts';

describe('Granular Styling & Brand Theme Layer', () => {
  beforeEach(() => {
    resetThemeManager();
  });

  it('should default to the neutral Midnight Cinema preset and expose all 4 built-in presets', () => {
    assert.equal(DEFAULT_THEME_ID, 'midnight-cinema');
    assert.equal(getActiveTheme().id, 'midnight-cinema');
    assert.equal(MIDNIGHT_CINEMA_THEME.palette.canvas, '#0b0c10');
    assert.equal(MIDNIGHT_CINEMA_THEME.palette.primary, '#e50914');
    assert.equal(GOLDEN_WIND_THEME.palette.primary, '#ffd447');
    assert.equal(GOLDEN_WIND_THEME.palette.accent, '#ff2a85');
    assert.equal(GOLDEN_WIND_THEME.palette.highlight, '#00e5ff');
    assert.equal(GOLDEN_WIND_THEME.brand.badgeText, 'VENTO AUREO');

    const ids = listThemePresets().map((p) => p.id);
    assert.deepEqual(ids, ['midnight-cinema', 'solar-anime', 'golden-wind', 'obsidian-sky']);
    assert.equal(resolveTheme('solar-anime'), SOLAR_ANIME_THEME);
    assert.equal(resolveTheme('midnight-cinema'), MIDNIGHT_CINEMA_THEME);
    assert.equal(resolveTheme('golden-wind'), GOLDEN_WIND_THEME);
    assert.equal(resolveTheme('obsidian-sky'), OBSIDIAN_SKY_THEME);
    assert.equal(resolveTheme('unknown-preset-id'), MIDNIGHT_CINEMA_THEME);
  });

  it('should support granular single-slice overrides without mutating the base preset', () => {
    const custom = composeTheme(GOLDEN_WIND_THEME, {
      id: 'passione-custom',
      palette: { primary: '#ffea00' },
      brand: { appName: 'Passione TV', playCtaLabel: '▶ Watch Episode' },
      motion: { hoverLiftPx: '-10px' },
    });

    assert.equal(custom.id, 'passione-custom');
    assert.equal(custom.palette.primary, '#ffea00');
    assert.equal(custom.palette.accent, GOLDEN_WIND_THEME.palette.accent);
    assert.equal(custom.brand.appName, 'Passione TV');
    assert.equal(custom.brand.badgeText, GOLDEN_WIND_THEME.brand.badgeText);
    assert.equal(custom.motion.hoverLiftPx, '-10px');
    assert.equal(GOLDEN_WIND_THEME.palette.primary, '#ffd447');
    assert.equal(GOLDEN_WIND_THEME.brand.appName, 'OpenClient');
  });

  it('should emit Shadow-DOM-piercing CSS variables, keyframes, and reduced-motion guards', () => {
    const vars = themeToCssVariables(GOLDEN_WIND_THEME);
    assert.equal(vars['--sbc-primary'], '#ffd447');
    assert.equal(vars['--sbc-accent'], '#ff2a85');
    assert.equal(vars['--sbc-hover-lift'], '-7px');
    assert.equal(vars['--sbc-hover-scale'], '1.035');

    const css = renderThemeStyleSheet(GOLDEN_WIND_THEME);
    assert.ok(css.includes(':root {'));
    assert.ok(css.includes('--sbc-cta-gradient:'));
    assert.ok(css.includes('@keyframes sbc-fade-up'));
    assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));
  });

  it('should apply CSS variables, attributes, and stylesheet to a target root and notify subscribers', () => {
    const props = new Map<string, string>();
    const attrs = new Map<string, string>();
    const styles = new Map<string, { id: string; textContent: string }>();
    const fakeRoot = {
      style: { setProperty: (k: string, v: string) => { props.set(k, v); } },
      setAttribute: (k: string, v: string) => { attrs.set(k, v); },
      ownerDocument: {
        getElementById: (id: string) => styles.get(id) ?? null,
        createElement: () => ({ id: '', textContent: '' }),
        head: { appendChild: (el: { id: string; textContent: string }) => { styles.set(el.id, el); } },
      },
    };

    const seen: string[] = [];
    const unsub = subscribeTheme((t) => seen.push(t.id));

    const applied = applyTheme('solar-anime', { brand: { appName: 'AnimeStream' } }, fakeRoot);
    assert.equal(applied.id, 'solar-anime');
    assert.equal(applied.brand.appName, 'AnimeStream');
    assert.equal(props.get('--sbc-primary'), '#ff6b00');
    assert.equal(attrs.get('data-sbc-theme'), 'solar-anime');
    assert.equal(attrs.get('data-sbc-motif'), 'cinema-glow');
    assert.ok(styles.get('sbc-active-theme-sheet')?.textContent?.includes('--sbc-primary: #ff6b00;'));
    assert.deepEqual(seen, ['solar-anime']);

    unsub();
    applyTheme('golden-wind', undefined, fakeRoot);
    assert.deepEqual(seen, ['solar-anime']);
    assert.equal(getActiveTheme().id, 'golden-wind');
  });

  it('should map declarative device capabilities to tv, mobile, and desktop presentation modes', () => {
    assert.equal(DEVICE_TARGET_OPTIONS.length, 7);
    assert.equal(resolveDeviceUiMode({ targetId: 'tizen', clientClass: 'smart-tv' }), 'tv');
    assert.equal(resolveDeviceUiMode({ targetId: 'playstation', clientClass: 'console' }), 'tv');
    assert.equal(resolveDeviceUiMode({ targetId: 'mobile-web', clientClass: 'browser', supportsTouch: true, supportsPointer: false }), 'mobile');
    assert.equal(resolveDeviceUiMode({ targetId: 'desktop-web', clientClass: 'browser', supportsPointer: true }), 'desktop');

    const attrs = new Map<string, string>();
    const props = new Map<string, string>();
    const root = {
      setAttribute: (k: string, v: string) => { attrs.set(k, v); },
      style: { setProperty: (k: string, v: string) => { props.set(k, v); } },
    };

    const res = applyDeviceTargetPresentation(
      {
        targetId: 'tizen',
        label: 'Samsung Tizen',
        clientClass: 'smart-tv',
        safeAreaInsetPx: 32,
        requiresVirtualKeyboard: true,
        playbackProfile: { maxBitrateKbps: 12000 },
      },
      root,
    );

    assert.equal(res.uiMode, 'tv');
    assert.equal(res.safeAreaInsetPx, 32);
    assert.equal(res.requiresVirtualKeyboard, true);
    assert.equal(attrs.get('data-ui-mode'), 'tv');
    assert.equal(attrs.get('data-device-target'), 'tizen');
    assert.equal(props.get('--sbc-safe-area-inset'), '32px');
    assert.ok(formatDeviceCapabilitySummary({ targetId: 'tizen', label: 'Samsung Tizen', clientClass: 'smart-tv', safeAreaInsetPx: 32 }).includes('32px overscan'));
  });

  it('should resolve, apply, persist, and toggle Dark <-> Light display themes cleanly', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
    };
    const props = new Map<string, string>();
    const attrs = new Map<string, string>();
    const styles = new Map<string, { id: string; textContent: string }>();
    const fakeRoot = {
      style: {
        setProperty: (k: string, v: string) => { props.set(k, v); },
        removeProperty: (k: string) => { props.delete(k); },
      },
      getAttribute: (k: string) => attrs.get(k) ?? null,
      setAttribute: (k: string, v: string) => { attrs.set(k, v); },
      ownerDocument: {
        getElementById: (id: string) => styles.get(id) ?? null,
        createElement: () => ({ id: '', textContent: '' }),
        head: { appendChild: (el: { id: string; textContent: string }) => { styles.set(el.id, el); } },
      },
    };

    assert.equal(DEFAULT_DISPLAY_THEME_STORAGE_KEY, 'openclient-theme');
    assert.ok(SBC_LIGHT_THEME_CSS.includes(':root[data-theme="light"], :host([data-theme="light"])'));
    assert.equal(LIGHT_THEME_CSS_VARIABLES['--sbc-canvas'], '#f8fafc');
    assert.equal(LIGHT_THEME_CSS_VARIABLES['--sbc-surface'], '#ffffff');
    assert.equal(LIGHT_THEME_CSS_VARIABLES['--sbc-text'], '#0f172a');
    assert.equal(LIGHT_THEME_CSS_VARIABLES['--sbc-glass'], 'rgba(255, 255, 255, 0.88)');
    assert.equal(LIGHT_THEME_CSS_VARIABLES['--sbc-rim'], 'inset 0 1px 0 rgba(255, 255, 255, 0.9)');

    // Fallback to prefers-color-scheme when storage is empty or blocked
    assert.equal(resolveInitialTheme('custom-theme', { storage, matchMedia: () => ({ matches: false }) }), 'dark');
    assert.equal(resolveInitialTheme('custom-theme', { storage, matchMedia: () => ({ matches: true }) }), 'light');
    assert.equal(
      resolveInitialTheme('custom-theme', {
        storage: { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } },
        matchMedia: () => ({ matches: true }),
      }),
      'light',
    );

    // Apply light display theme via both applyDisplayTheme and overloaded applyTheme
    const lightMode = applyTheme('light', 'custom-theme', { storage, targetRoot: fakeRoot });
    assert.equal(lightMode, 'light');
    assert.equal(attrs.get('data-theme'), 'light');
    assert.equal(props.get('color-scheme'), 'light');
    assert.equal(props.get('--sbc-canvas'), '#f8fafc');
    assert.equal(store.get('custom-theme'), 'light');
    assert.equal(resolveInitialTheme('custom-theme', { storage, matchMedia: () => ({ matches: false }) }), 'light');
    assert.ok(styles.get('sbc-display-theme-sheet')?.textContent?.includes('--sbc-canvas: #f8fafc;'));

    // Switching brand preset while in light display mode preserves light surface tokens
    applyTheme('solar-anime', undefined, fakeRoot);
    assert.equal(props.get('--sbc-primary'), '#ff6b00');
    assert.equal(props.get('--sbc-canvas'), '#f8fafc');

    // Toggle light -> dark removes light inline overrides and persists dark
    const toggledDark = toggleTheme('custom-theme', { storage, targetRoot: fakeRoot });
    assert.equal(toggledDark, 'dark');
    assert.equal(attrs.get('data-theme'), 'dark');
    assert.equal(props.get('color-scheme'), 'dark');
    assert.equal(props.has('--sbc-canvas'), false);
    assert.equal(store.get('custom-theme'), 'dark');

    // Toggle dark -> light and applyDisplayTheme dark with explicit darkFallbackVariables
    assert.equal(toggleTheme('custom-theme', { storage, targetRoot: fakeRoot }), 'light');
    assert.equal(
      applyDisplayTheme('dark', 'custom-theme', {
        storage,
        targetRoot: fakeRoot,
        darkFallbackVariables: { '--sbc-canvas': '#0b0c10' },
      }),
      'dark',
    );
    assert.equal(props.get('--sbc-canvas'), '#0b0c10');
  });
});
