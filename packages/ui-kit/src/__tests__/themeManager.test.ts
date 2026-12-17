import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import {
  applyDeviceTargetPresentation,
  applyTheme,
  composeTheme,
  DEFAULT_THEME_ID,
  DEVICE_TARGET_OPTIONS,
  formatDeviceCapabilitySummary,
  getActiveTheme,
  GOLDEN_WIND_THEME,
  listThemePresets,
  MIDNIGHT_CINEMA_THEME,
  OBSIDIAN_SKY_THEME,
  renderThemeStyleSheet,
  resetThemeManager,
  resolveDeviceUiMode,
  resolveTheme,
  SOLAR_ANIME_THEME,
  subscribeTheme,
  themeToCssVariables,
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
});
