import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  LAYOUT_BREAKPOINT_TICKS,
  LAYOUT_INSPECTOR_PRESETS,
  SbcHero,
  SbcLayoutInspector,
  SbcMediaCard,
  bindContainerDisplayMatrix,
  buildLayoutInspectorQuery,
  canPlayAmbientPreview,
  detectRuntimeAmbientPreviewGate,
  measureElementBoxLeaks,
  parseLayoutDimensionsQuery,
  resolveDisplayLayout,
  teardownAmbientVideo,
  type ContainerLayoutTarget,
  type ContainmentNodeLike,
} from '../dist-lib/index.js';
import { mountComponent } from './helpers/domTestHarness.ts';

interface MockBox extends ContainerLayoutTarget {
  width: number;
  height: number;
  attrs: Map<string, string>;
}

function createMockBox(width: number, height: number): MockBox {
  const attrs = new Map<string, string>();
  const box: MockBox = {
    width,
    height,
    attrs,
    getBoundingClientRect: () => ({ width: box.width, height: box.height }),
    setAttribute: (k, v) => { attrs.set(k, v); },
    style: { setProperty: () => {} },
  };
  return box;
}

describe('[SPEC-LAY-002] <sbc-layout-inspector> 4-Control Display Matrix DevTools & 0->1 Containment Sweep', () => {
  it('should expose all 7 DeviceContext presets, strictBinding toggle, numeric WxH, Rotate, 0->1 scrub, and URL sync', () => {
    const prevWin = Reflect.get(globalThis, 'window');
    let replacedUrl = '';

    Reflect.set(globalThis, 'window', {
      location: { protocol: 'https:', pathname: '/workbench/', search: '?tab=home', hash: '' },
      history: {
        state: null,
        replaceState: (_s: unknown, _t: string, url: string) => { replacedUrl = url; },
      },
    });

    try {
      assert.equal(LAYOUT_INSPECTOR_PRESETS.length, 7);
      assert.deepEqual([...LAYOUT_BREAKPOINT_TICKS], [320, 640, 1024, 1440, 1920]);

      const box = createMockBox(1280, 720);
      const ctrl = bindContainerDisplayMatrix(box, { targetId: 'desktop-web', clientClass: 'browser' });
      const mounted = mountComponent(SbcLayoutInspector);
      mounted.el.attachController(ctrl);

      assert.equal(mounted.el.open, false);
      assert.match(mounted.root.innerHTML, /Inspect Layout/);

      mounted.root.querySelector('button[data-action="toggle"]')?.click();
      assert.equal(mounted.el.open, true);
      assert.ok(mounted.dispatched.some((e) => e.type === 'sbc-layout-inspector-toggle' && e.detail.open === true));

      // Control 2: TV 720p D-Pad Low-RAM preset
      mounted.root.querySelector('button[data-preset="tv-720p"]')?.click();
      assert.equal(ctrl.getLayout().mode, 'tv-10ft');
      assert.equal(ctrl.getLayout().navChrome, 'collapsed-rail');
      assert.equal(ctrl.getLayout().strictBinding, false);
      assert.match(mounted.el.shareableQuery, /layout=tv-10ft/);
      assert.match(mounted.el.shareableQuery, /layoutW=1280/);
      assert.match(mounted.el.shareableQuery, /layoutH=720/);
      assert.match(replacedUrl, /\/workbench\/\?tab=home&layout=tv-10ft/);

      // Control 2: Landscape short-height preset
      mounted.root.querySelector('button[data-preset="mobile-landscape"]')?.click();
      assert.equal(ctrl.getLayout().mode, 'mobile-landscape');
      assert.equal(ctrl.getLayout().heroDensity, 'compact');

      // Control 3: Precision numeric W x H + Rotate
      const wInput = mounted.root.querySelector('input[data-control="width"]');
      const hInput = mounted.root.querySelector('input[data-control="height"]');
      assert.ok(wInput && hInput);
      wInput.value = '390';
      hInput.value = '844';
      wInput.dispatchEvent({ type: 'change' });
      assert.equal(ctrl.getLayout().mode, 'mobile-compact');
      assert.equal(ctrl.getLayout().containerWidth, 390);
      assert.equal(ctrl.getLayout().containerHeight, 844);

      mounted.root.querySelector('button[data-action="rotate"]')?.click();
      assert.equal(ctrl.getLayout().containerWidth, 844);
      assert.equal(ctrl.getLayout().containerHeight, 390);
      assert.equal(ctrl.getLayout().mode, 'mobile-landscape');

      // Control 3: Continuous 0 -> 1 scrub bar preserves exact <input> node reference across sequential drags
      const scaleInput = mounted.root.querySelector('input[data-control="scale"]');
      assert.ok(scaleInput);
      scaleInput.value = '0.1';
      scaleInput.dispatchEvent({ type: 'input' });
      assert.equal(mounted.root.querySelector('input[data-control="scale"]'), scaleInput, 'First input event must NOT destroy slider node');
      assert.equal(ctrl.getLayout().mode, 'mobile-compact');
      assert.equal(mounted.root.querySelector('[data-readout="mode"]')?.textContent, 'mobile-compact');

      scaleInput.value = '0.5';
      scaleInput.dispatchEvent({ type: 'input' });
      assert.equal(mounted.root.querySelector('input[data-control="scale"]'), scaleInput, 'Mid-drag input event must preserve slider node');
      assert.equal(ctrl.getLayout().mode, 'desktop-standard');
      assert.equal(mounted.root.querySelector('[data-readout="mode"]')?.textContent, 'desktop-standard');

      scaleInput.value = '0.95';
      scaleInput.dispatchEvent({ type: 'input' });
      assert.equal(mounted.root.querySelector('input[data-control="scale"]'), scaleInput, 'Final drag input event must preserve slider node');
      assert.equal(ctrl.getLayout().mode, 'desktop-wide');
      assert.equal(ctrl.getLayout().overrideSource, 'scale');
      assert.equal(mounted.root.querySelector('[data-readout="mode"]')?.textContent, 'desktop-wide');
      assert.match(mounted.root.querySelector('[data-readout="scale"]')?.textContent ?? '', /^0\.95 · /);

      // Control 1: Toggle Strict Binding (Auto) back on
      const strictInput = mounted.root.querySelector('input[data-control="strict"]');
      assert.ok(strictInput);
      strictInput.checked = true;
      strictInput.dispatchEvent({ type: 'change' });
      assert.equal(ctrl.getLayout().strictBinding, true);
      assert.equal(ctrl.getLayout().isOverridden, false);
      assert.equal(buildLayoutInspectorQuery(ctrl.getLayout(), '?tab=home'), '?tab=home');

      // Query round-trip with ?layoutW=&layoutH=
      const parsedDims = parseLayoutDimensionsQuery('?layoutW=768&layoutH=1024');
      assert.deepEqual(parsedDims, { width: 768, height: 1024 });
      const resolvedQuery = resolveDisplayLayout({ targetId: 'desktop-web' }, { width: 1280, height: 720 }, {
        querySearch: '?layoutW=390&layoutH=844',
      });
      assert.equal(resolvedQuery.mode, 'mobile-compact');
      assert.equal(resolvedQuery.overrideSource, 'query');

      ctrl.disconnect();
      mounted.el.disconnectedCallback();
    } finally {
      Reflect.set(globalThis, 'window', prevWin);
    }
  });

  it('should execute 1-click 0->1 containment sweep, detect box/SVG leaks, and restore prior controller state', () => {
    const cleanRoot: ContainmentNodeLike = {
      getBoundingClientRect: () => ({ left: 0, right: 1280, top: 0, bottom: 720, width: 1280, height: 720 }),
      querySelectorAll: (sel: string) =>
        sel === 'svg text'
          ? [{
              parentElement: { getBoundingClientRect: () => ({ left: 10, right: 200, top: 10, bottom: 50, width: 190, height: 40 }) },
              getBoundingClientRect: () => ({ left: 16, right: 180, top: 18, bottom: 38, width: 164, height: 20 }),
            }]
          : [{ getBoundingClientRect: () => ({ left: 20, right: 220, top: 60, bottom: 100, width: 200, height: 40 }) }],
    };

    const leakyRoot: ContainmentNodeLike = {
      getBoundingClientRect: () => ({ left: 0, right: 320, top: 0, bottom: 600, width: 320, height: 600 }),
      querySelectorAll: (sel: string) =>
        sel === 'svg text'
          ? [{
              parentElement: { getBoundingClientRect: () => ({ left: 10, right: 100, top: 10, bottom: 40, width: 90, height: 30 }) },
              getBoundingClientRect: () => ({ left: 10, right: 135, top: 12, bottom: 34, width: 125, height: 22 }),
            }]
          : [{ getBoundingClientRect: () => ({ left: 10, right: 380, top: 50, bottom: 90, width: 370, height: 40 }) }],
    };

    assert.equal(measureElementBoxLeaks(cleanRoot), 0);
    assert.equal(measureElementBoxLeaks(leakyRoot), 2);

    const box = createMockBox(1280, 720);
    const ctrl = bindContainerDisplayMatrix(box, { targetId: 'desktop-web', clientClass: 'browser' });
    const mounted = mountComponent(SbcLayoutInspector, { props: { open: true, syncUrl: false } });
    mounted.el.attachController(ctrl, cleanRoot);

    mounted.root.querySelector('button[data-action="sweep"]')?.click();
    assert.ok(mounted.el.lastAuditReport);
    assert.equal(mounted.el.lastAuditReport?.totalSteps, 11);
    assert.equal(mounted.el.lastAuditReport?.totalLeaks, 0);
    assert.equal(mounted.el.lastAuditReport?.passed, true);
    assert.equal(ctrl.getLayout().strictBinding, true);
    assert.ok(mounted.dispatched.some((e) => e.type === 'sbc-layout-inspector-sweep'));

    mounted.el.targetElement = leakyRoot;
    const leakyReport = mounted.el.runSweep(5);
    assert.equal(leakyReport?.passed, false);
    assert.equal(leakyReport?.totalLeaks, 10);

    ctrl.disconnect();
    mounted.el.disconnectedCallback();
  });
});

describe('[SPEC-VIS-004] Gated Muted Ambient Video Previews (canPlayAmbientPreview, <sbc-hero>, <sbc-media-card>)', () => {
  it('should gate ambient previews strictly on reducedMotion, lowMemoryMode, saveData, and low-RAM TV profiles', () => {
    assert.equal(canPlayAmbientPreview({ reducedMotion: false, lowMemoryMode: false, saveData: false, clientClass: 'browser' }), true);
    assert.equal(canPlayAmbientPreview({ reducedMotion: true, clientClass: 'browser' }), false);
    assert.equal(canPlayAmbientPreview({ lowMemoryMode: true, clientClass: 'browser' }), false);
    assert.equal(canPlayAmbientPreview({ saveData: true, clientClass: 'browser' }), false);
    assert.equal(canPlayAmbientPreview({ clientClass: 'smart-tv' }), false);
    assert.equal(canPlayAmbientPreview({ clientClass: 'browser', maxMemoryMb: 512 }), false);
    assert.equal(canPlayAmbientPreview({ clientClass: 'smart-tv', lowMemoryMode: false, maxMemoryMb: 2048 }), true);

    const runtimeGate = detectRuntimeAmbientPreviewGate({ saveData: true, clientClass: 'browser' });
    assert.equal(runtimeGate.saveData, true);
    assert.equal(canPlayAmbientPreview(runtimeGate), false);
  });

  it('should mount muted playsinline loop preload=metadata preview on <sbc-hero> only when allowed and tear down cleanly', () => {
    const allowed = mountComponent(SbcHero, {
      attrs: { 'preview-url': 'https://cdn.example.invalid/hero-preview.mp4' },
      props: {
        previewGate: { reducedMotion: false, lowMemoryMode: false, saveData: false, clientClass: 'browser' },
        item: { id: 'h-1', title: 'Sintel', backdropUrl: 'https://cdn.example.invalid/poster.jpg' },
      },
    });
    assert.match(allowed.root.innerHTML, /<video class="hero-video"/);
    assert.match(allowed.root.innerHTML, /preload="metadata"/);
    assert.match(allowed.root.innerHTML, /muted/);
    assert.match(allowed.root.innerHTML, /playsinline/);
    assert.match(allowed.root.innerHTML, /loop/);

    let paused = false;
    let removedSrc = false;
    let loaded = false;
    let removedNode = false;
    const fakeVideo = {
      src: 'https://cdn.example.invalid/hero-preview.mp4',
      pause() { paused = true; },
      removeAttribute(name: string) { if (name === 'src') removedSrc = true; },
      load() { loaded = true; },
      remove() { removedNode = true; },
    };
    assert.equal(teardownAmbientVideo({ querySelectorAll: () => [fakeVideo] }), 1);
    assert.equal(paused, true);
    assert.equal(removedSrc, true);
    assert.equal(fakeVideo.src, '');
    assert.equal(loaded, true);
    assert.equal(removedNode, true);

    allowed.el.disconnectedCallback();
    assert.equal(allowed.root.innerHTML, '');

    const blocked = mountComponent(SbcHero, {
      attrs: { 'preview-url': 'https://cdn.example.invalid/hero-preview.mp4' },
      props: {
        previewGate: { reducedMotion: true, clientClass: 'browser' },
        item: { id: 'h-2', title: 'Sintel', backdropUrl: 'https://cdn.example.invalid/poster.jpg' },
      },
    });
    assert.doesNotMatch(blocked.root.innerHTML, /<video/);
    blocked.el.disconnectedCallback();
  });

  it('should mount hover/focus muted preview on <sbc-media-card> and deterministically remove <video> on unhover, blur, and disconnect', () => {
    const card = mountComponent(SbcMediaCard, {
      attrs: { 'preview-url': 'https://cdn.example.invalid/card-preview.mp4' },
      props: {
        previewGate: { reducedMotion: false, lowMemoryMode: false, saveData: false, clientClass: 'browser' },
        item: { id: 'c-1', title: 'Cyber City', posterUrl: 'https://cdn.example.invalid/poster.jpg' },
      },
    });

    assert.doesNotMatch(card.root.innerHTML, /<video/);
    card.root.querySelector('button.card')?.dispatchEvent({ type: 'mouseenter' });
    assert.match(card.root.innerHTML, /<video class="preview-video"/);
    assert.match(card.root.innerHTML, /preload="metadata"/);

    card.root.querySelector('button.card')?.dispatchEvent({ type: 'mouseleave' });
    assert.doesNotMatch(card.root.innerHTML, /<video/);

    card.root.querySelector('button.card')?.dispatchEvent({ type: 'focus' });
    assert.match(card.root.innerHTML, /<video class="preview-video"/);

    card.root.querySelector('button.card')?.dispatchEvent({ type: 'blur' });
    assert.doesNotMatch(card.root.innerHTML, /<video/);

    card.root.querySelector('button.card')?.dispatchEvent({ type: 'mouseenter' });
    assert.match(card.root.innerHTML, /<video class="preview-video"/);
    card.el.disconnectedCallback();
    assert.equal(card.root.innerHTML, '');

    // Blocked on Low-RAM Smart TV profile
    const tvCard = mountComponent(SbcMediaCard, {
      props: {
        previewUrl: 'https://cdn.example.invalid/card-preview.mp4',
        previewGate: { clientClass: 'smart-tv', lowMemoryMode: true },
        item: { id: 'c-2', title: 'Cyber City', posterUrl: 'https://cdn.example.invalid/poster.jpg' },
      },
    });
    tvCard.root.querySelector('button.card')?.dispatchEvent({ type: 'mouseenter' });
    assert.doesNotMatch(tvCard.root.innerHTML, /<video/);
    tvCard.el.disconnectedCallback();
  });
});
