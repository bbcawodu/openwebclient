import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_SCALE_RANGE,
  DISPLAY_LAYOUT_MATRIX,
  SbcDevToolsOverlay,
  SbcSideNav,
  bindContainerDisplayMatrix,
  containerWidthToScale,
  parseLayoutQueryOverride,
  parseLayoutScaleQuery,
  resolveDisplayLayout,
  sampleContinuousScaleSteps,
  scaleToContainerWidth,
  type ContainerLayoutTarget,
  type ResolvedDisplayLayout,
} from '../dist-lib/index.js';
import { mountComponent } from './helpers/domTestHarness.ts';

interface MockContainer extends ContainerLayoutTarget {
  width: number;
  height: number;
  attrs: Map<string, string>;
  cssVars: Map<string, string>;
}

function createMockContainer(width: number, height: number): MockContainer {
  const attrs = new Map<string, string>();
  const cssVars = new Map<string, string>();
  const box: MockContainer = {
    width,
    height,
    attrs,
    cssVars,
    getBoundingClientRect: () => ({ width: box.width, height: box.height }),
    setAttribute: (k, v) => { attrs.set(k, v); },
    style: { setProperty: (k, v) => { cssVars.set(k, v); } },
  };
  return box;
}

describe('[SPEC-LAY-001] Deterministic Container-Aware Display Matrix & Continuous 0->1 Scale', () => {
  it('should resolve every non-TV and lean-back TV matrix row deterministically', () => {
    const desktop = { targetId: 'desktop-web', clientClass: 'browser' };
    const tv = { targetId: 'tizen', clientClass: 'smart-tv' };
    const dpad = { targetId: 'custom', inputMode: 'dpad' };

    assert.equal(Object.keys(DISPLAY_LAYOUT_MATRIX).length, 7);

    const mCompact = resolveDisplayLayout(desktop, { width: 390, height: 844 });
    assert.equal(mCompact.mode, 'mobile-compact');
    assert.equal(mCompact.navChrome, 'bottom-bar');
    assert.equal(mCompact.gridColumns, 1);
    assert.equal(mCompact.diagramMode, 'stacked');
    assert.equal(mCompact.strictBinding, true);

    const mLandscape = resolveDisplayLayout(desktop, { width: 800, height: 420 });
    assert.equal(mLandscape.mode, 'mobile-landscape');
    assert.equal(mLandscape.navChrome, 'top-bar-drawer');
    assert.equal(mLandscape.heroDensity, 'compact');

    const tablet = resolveDisplayLayout(desktop, { width: 768, height: 1024 });
    assert.equal(tablet.mode, 'tablet-split');
    assert.equal(tablet.navChrome, 'top-bar-drawer');
    assert.equal(tablet.gridColumns, 2);

    const std = resolveDisplayLayout(desktop, { width: 1280, height: 800 });
    assert.equal(std.mode, 'desktop-standard');
    assert.equal(std.navChrome, 'top-bar');
    assert.equal(std.gridColumns, 3);

    const wide = resolveDisplayLayout(desktop, { width: 1600, height: 900 });
    assert.equal(wide.mode, 'desktop-wide');
    assert.equal(wide.gridColumns, 4);
    assert.equal(wide.heroDensity, 'cinema');

    const shortWide = resolveDisplayLayout(desktop, { width: 1600, height: 480 });
    assert.equal(shortWide.mode, 'desktop-wide');
    assert.equal(shortWide.heroDensity, 'compact');

    const tvCompact = resolveDisplayLayout(tv, { width: 1024, height: 720 });
    assert.equal(tvCompact.mode, 'tv-compact');
    assert.equal(tvCompact.navChrome, 'collapsed-rail');
    assert.equal(tvCompact.gridColumns, 3);
    assert.equal(tvCompact.minHitTargetPx, 48);

    const tv10ft = resolveDisplayLayout(dpad, { width: 1280, height: 720 });
    assert.equal(tv10ft.mode, 'tv-10ft');
    assert.equal(tv10ft.gridColumns, 4);

    const tv4k = resolveDisplayLayout(tv, { width: 1920, height: 1080 });
    assert.equal(tv4k.mode, 'tv-10ft');
    assert.equal(tv4k.gridColumns, 5);
  });

  it('should enforce strictBinding and override precedence across API, scale, and URL query inputs', () => {
    const desktop = { targetId: 'desktop-web', clientClass: 'browser' };

    assert.equal(parseLayoutQueryOverride('?layout=tv-10ft'), 'tv-10ft');
    assert.equal(parseLayoutQueryOverride('?layout=auto'), 'auto');
    assert.equal(parseLayoutQueryOverride('?layout=unknown'), null);
    assert.equal(parseLayoutQueryOverride(''), null);
    assert.equal(parseLayoutScaleQuery('?layoutScale=0.5'), 0.5);
    assert.equal(parseLayoutScaleQuery('?layoutScale=2.5'), 1);
    assert.equal(parseLayoutScaleQuery('?layoutScale=abc'), null);

    const apiOverride = resolveDisplayLayout(desktop, { width: 1280, height: 800 }, {
      strictBinding: false, overrideMode: 'mobile-compact', querySearch: '?layout=tv-10ft',
    });
    assert.equal(apiOverride.mode, 'mobile-compact');
    assert.equal(apiOverride.overrideSource, 'api');
    assert.equal(apiOverride.isOverridden, true);
    assert.equal(apiOverride.strictBinding, false);

    const queryMode = resolveDisplayLayout(desktop, { width: 1280, height: 800 }, { querySearch: '?layout=tv-10ft' });
    assert.equal(queryMode.mode, 'tv-10ft');
    assert.equal(queryMode.overrideSource, 'query');
    assert.equal(queryMode.isOverridden, true);

    const queryScale = resolveDisplayLayout(desktop, { width: 1280, height: 800 }, { querySearch: '?layoutScale=0.0' });
    assert.equal(queryScale.mode, 'mobile-compact');
    assert.equal(queryScale.containerWidth, 320);
    assert.equal(queryScale.overrideSource, 'query');

    const queryAuto = resolveDisplayLayout(desktop, { width: 1280, height: 800 }, { querySearch: '?layout=auto&layoutScale=0.0' });
    assert.equal(queryAuto.mode, 'desktop-standard');
    assert.equal(queryAuto.isOverridden, false);
    assert.equal(queryAuto.strictBinding, true);

    const strictLocked = resolveDisplayLayout(desktop, { width: 1280, height: 800 }, {
      strictBinding: true, overrideMode: 'mobile-compact', overrideScale: 0, querySearch: '?layout=tv-10ft',
    });
    assert.equal(strictLocked.mode, 'desktop-standard');
    assert.equal(strictLocked.strictBinding, true);
    assert.equal(strictLocked.isOverridden, false);
  });

  it('should sweep continuous 0->1 dogfood scale across all 11 steps and return cleanly to ResizeObserver on strictBinding(true)', () => {
    assert.equal(DEFAULT_SCALE_RANGE.minWidth, 320);
    assert.equal(DEFAULT_SCALE_RANGE.maxWidth, 1920);
    assert.equal(scaleToContainerWidth(-0.5), 320);
    assert.equal(scaleToContainerWidth(0.5), 1120);
    assert.equal(scaleToContainerWidth(2), 1920);
    assert.equal(containerWidthToScale(320), 0);
    assert.equal(containerWidthToScale(1120), 0.5);
    assert.equal(containerWidthToScale(2500), 1);
    assert.equal(containerWidthToScale(Number.NaN), 0);

    const steps = sampleContinuousScaleSteps(11);
    assert.equal(steps.length, 11);
    assert.equal(steps[0]?.scale, 0);
    assert.equal(steps[0]?.width, 320);
    assert.equal(steps[10]?.scale, 1);
    assert.equal(steps[10]?.width, 1920);

    const prevRo = Reflect.get(globalThis, 'ResizeObserver');
    const roState: {
      cb: ((entries: ReadonlyArray<{ contentRect: { width: number; height: number } }>) => void) | null;
      disconnectCount: number;
    } = { cb: null, disconnectCount: 0 };

    class FakeResizeObserver {
      constructor(cb: (entries: ReadonlyArray<{ contentRect: { width: number; height: number } }>) => void) {
        roState.cb = cb;
      }
      observe(): void {}
      disconnect(): void { roState.disconnectCount += 1; }
    }

    Reflect.set(globalThis, 'ResizeObserver', FakeResizeObserver);

    try {
      const box = createMockContainer(1280, 800);
      const events: ResolvedDisplayLayout[] = [];
      const ctrl = bindContainerDisplayMatrix(box, { targetId: 'desktop-web', clientClass: 'browser' }, {
        onChange: (layout) => events.push(layout),
      });

      assert.equal(ctrl.getLayout().mode, 'desktop-standard');
      const seenModes = new Set<string>();

      for (const step of steps) {
        const res = ctrl.setOverrideScale(step.scale);
        seenModes.add(res.mode);
        assert.equal(res.containerWidth, step.width);
        assert.equal(res.isOverridden, true);
        assert.equal(res.strictBinding, false);
        assert.equal(res.overrideSource, 'scale');
        assert.equal(box.attrs.get('data-layout-override'), 'true');
        assert.equal(box.attrs.get('data-layout-scale'), step.scale.toFixed(2));
      }

      assert.deepEqual([...seenModes], ['mobile-compact', 'tablet-split', 'desktop-standard', 'desktop-wide']);

      const restored = ctrl.setStrictBinding(true);
      assert.equal(restored.strictBinding, true);
      assert.equal(restored.isOverridden, false);
      assert.equal(restored.mode, 'desktop-standard');
      assert.equal(box.attrs.get('data-layout-strict'), 'true');
      assert.equal(box.attrs.get('data-layout-override'), 'false');

      // Bidirectional live ResizeObserver transitions: 1280 -> 390 -> 768 -> 1440 -> 1280
      roState.cb?.([{ contentRect: { width: 390, height: 844 } }]);
      assert.equal(ctrl.getLayout().mode, 'mobile-compact');
      assert.equal(ctrl.getLayout().navChrome, 'bottom-bar');

      roState.cb?.([{ contentRect: { width: 768, height: 1024 } }]);
      assert.equal(ctrl.getLayout().mode, 'tablet-split');
      assert.equal(ctrl.getLayout().navChrome, 'top-bar-drawer');

      roState.cb?.([{ contentRect: { width: 1440, height: 900 } }]);
      assert.equal(ctrl.getLayout().mode, 'desktop-wide');

      roState.cb?.([{ contentRect: { width: 1280, height: 800 } }]);
      assert.equal(ctrl.getLayout().mode, 'desktop-standard');

      const tvLayout = ctrl.setDeviceContext({ targetId: 'tizen', clientClass: 'smart-tv' });
      assert.equal(tvLayout.mode, 'tv-10ft');
      assert.equal(tvLayout.navChrome, 'collapsed-rail');

      const beforeDisconnect = events.length;
      ctrl.disconnect();
      ctrl.disconnect();
      assert.equal(roState.disconnectCount, 1);

      roState.cb?.([{ contentRect: { width: 390, height: 844 } }]);
      assert.equal(events.length, beforeDisconnect);
    } finally {
      Reflect.set(globalThis, 'ResizeObserver', prevRo);
    }
  });

  it('should fall back cleanly to window.resize when ResizeObserver is unavailable and remove listener on disconnect', () => {
    const prevRo = Reflect.get(globalThis, 'ResizeObserver');
    const prevWin = Reflect.get(globalThis, 'window');
    const listeners = new Set<() => void>();

    Reflect.set(globalThis, 'ResizeObserver', undefined);
    Reflect.set(globalThis, 'window', {
      innerWidth: 1280,
      innerHeight: 800,
      location: { search: '' },
      addEventListener: (_ev: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_ev: string, fn: () => void) => listeners.delete(fn),
    });

    try {
      const box = createMockContainer(0, 0);
      const ctrl = bindContainerDisplayMatrix(box, { targetId: 'desktop-web' });
      assert.equal(ctrl.getLayout().mode, 'desktop-standard');
      assert.equal(listeners.size, 1);

      box.width = 400;
      box.height = 800;
      for (const fn of listeners) fn();
      assert.equal(ctrl.getLayout().mode, 'mobile-compact');

      ctrl.setOverrideMode('tv-10ft');
      assert.equal(ctrl.getLayout().mode, 'tv-10ft');
      assert.equal(ctrl.refresh().mode, 'tv-10ft');

      ctrl.disconnect();
      assert.equal(listeners.size, 0);
    } finally {
      Reflect.set(globalThis, 'ResizeObserver', prevRo);
      Reflect.set(globalThis, 'window', prevWin);
    }
  });
});

describe('[SPEC-VIS-003] Display Matrix DOM tokens, bottom-bar SbcSideNav & DevTools layout controls', () => {
  it('should stamp Display Matrix attributes and CSS vars, render bottom-bar nav, and dispatch DevTools layout events', () => {
    const box = createMockContainer(390, 844);
    const ctrl = bindContainerDisplayMatrix(box, { targetId: 'desktop-web' });
    assert.equal(box.attrs.get('data-layout-mode'), 'mobile-compact');
    assert.equal(box.attrs.get('data-nav-chrome'), 'bottom-bar');
    assert.equal(box.cssVars.get('--sbc-grid-cols'), '1');
    assert.equal(box.cssVars.get('--sbc-min-hit-target'), '44px');
    ctrl.disconnect();

    const nav = mountComponent(SbcSideNav, { attrs: { layout: 'bottom-bar' } });
    assert.equal(nav.el.layout, 'bottom-bar');
    assert.ok(nav.root.innerHTML.includes(':host([layout="bottom-bar"])'));
    assert.equal(nav.root.querySelectorAll('button[data-path]').length, 5);

    nav.el.layout = 'top-bar';
    assert.equal(nav.el.layout, 'top-bar');
    nav.el.layout = 'drawer';
    assert.equal(nav.el.layout, 'drawer');
    nav.el.layout = 'rail';
    assert.equal(nav.el.layout, 'rail');

    const dev = mountComponent(SbcDevToolsOverlay, {
      props: {
        open: true,
        snapshot: {
          targetId: 'desktop-web',
          layoutControl: {
            activeMode: 'desktop-standard',
            navChrome: 'top-bar',
            strictBinding: true,
            isOverridden: false,
            overrideMode: 'auto',
            scale01: 0.6,
            containerWidth: 1280,
            containerHeight: 800,
            modeOptions: [{ id: 'auto', label: 'Auto' }, { id: 'mobile-compact', label: 'Mobile' }],
          },
        },
      },
    });

    const strictInput = dev.root.querySelector('input[data-layout-strict]');
    assert.ok(strictInput);
    strictInput.checked = false;
    strictInput.dispatchEvent({ type: 'change' });

    const scaleInput = dev.root.querySelector('input[data-layout-scale]');
    assert.ok(scaleInput);
    scaleInput.value = '0.25';
    scaleInput.dispatchEvent({ type: 'input' });
    dev.el.snapshot = {
      targetId: 'desktop-web',
      layoutControl: {
        activeMode: 'tablet-split', navChrome: 'top-bar-drawer', strictBinding: false,
        isOverridden: true, overrideMode: 'auto', scale01: 0.25,
        containerWidth: 720, containerHeight: 800, modeOptions: [{ id: 'auto', label: 'Auto' }],
      },
    };
    scaleInput.dispatchEvent({ type: 'change' });

    const modeBtn = dev.root.querySelector('button[data-layout="mobile-compact"]');
    modeBtn?.click();

    const eventTypes = dev.dispatched.map((e) => e.type);
    assert.ok(eventTypes.includes('sbc-devtools-layout-strict-change'));
    assert.ok(eventTypes.includes('sbc-devtools-layout-scale-change'));
  });
});
