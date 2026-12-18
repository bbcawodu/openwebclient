import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { SbcSlider } from '../atoms/SbcSlider.ts';
import { SbcLayoutInspector } from '../components/SbcLayoutInspector.ts';
import { bindContainerDisplayMatrix } from '../layout/containerLayoutObserver.ts';
import { PatchableElement } from '../patchableElement.ts';
import { LIGHT_THEME_CSS_VARIABLES, themeToCssVariables, MIDNIGHT_CINEMA_THEME } from '../theme/index.ts';

interface FakeNode {
  tagName?: string;
  textContent: string;
  value: string;
  hidden?: boolean;
  attrs: Map<string, string>;
  classes: Set<string>;
  listeners: Map<string, Array<(e?: unknown) => void>>;
  classList: { toggle(name: string, force?: boolean): boolean };
  getAttribute(k: string): string | null;
  setAttribute(k: string, v: string): void;
  removeAttribute(k: string): void;
  addEventListener(type: string, fn: (e?: unknown) => void): void;
  dispatch(type: string): void;
}

function createFakeNode(tagName = 'DIV'): FakeNode {
  const attrs = new Map<string, string>();
  const classes = new Set<string>();
  const listeners = new Map<string, Array<(e?: unknown) => void>>();
  return {
    tagName,
    textContent: '',
    value: '',
    attrs,
    classes,
    listeners,
    classList: {
      toggle(name: string, force?: boolean): boolean {
        const next = force ?? !classes.has(name);
        if (next) classes.add(name);
        else classes.delete(name);
        return next;
      },
    },
    getAttribute: (k) => attrs.get(k) ?? null,
    setAttribute: (k, v) => { attrs.set(k, v); },
    removeAttribute: (k) => { attrs.delete(k); },
    addEventListener: (type, fn) => {
      const list = listeners.get(type) ?? [];
      list.push(fn);
      listeners.set(type, list);
    },
    dispatch: (type) => {
      for (const fn of listeners.get(type) ?? []) fn({ type });
    },
  };
}

function attachFakeShadow(host: object, nodesBySelector: Record<string, FakeNode>): {
  shadow: Record<string, unknown>;
  emitted: Array<{ type?: string; detail?: { value?: number } }>;
  getHtmlWrites: () => number;
} {
  let htmlWrites = 0;
  let html = '';
  const emitted: Array<{ type?: string; detail?: { value?: number } }> = [];
  const shadow: Record<string, unknown> = {
    childNodes: [] as unknown[],
    activeElement: null as unknown,
    adoptedStyleSheets: [] as unknown[],
    get innerHTML() { return html; },
    set innerHTML(v: string) {
      html = v;
      htmlWrites += 1;
      shadow.childNodes = v ? [{}] : [];
    },
    querySelector: (sel: string) => nodesBySelector[sel] ?? null,
    querySelectorAll: () => [],
    prepend: () => {},
  };

  Object.assign(host, {
    shadowRoot: shadow,
    attachShadow: () => shadow,
    dispatchEvent: (ev: { type?: string; detail?: { value?: number } }) => {
      emitted.push(ev);
      return true;
    },
  });

  return { shadow, emitted, getHtmlWrites: () => htmlWrites };
}

class DemoPatchable extends PatchableElement {
  updateTitle(title: string, inputVal: string): void {
    this.mountOnce(':host{display:block}', '<div data-bind="t"></div><input data-bind="in" />');
    this.patchText('[data-bind="t"]', title);
    this.patchInputValue('[data-bind="in"]', inputVal);
  }
}

describe('PatchableElement, SbcSlider, post-preset scale reset, and theme token guard', () => {
  it('should mount PatchableElement strictly once and guard active inputs from value clobbering', () => {
    const el = new DemoPatchable();
    const titleNode = createFakeNode('DIV');
    const inputNode = createFakeNode('INPUT');
    const { shadow, getHtmlWrites } = attachFakeShadow(el, {
      '[data-bind="t"]': titleNode,
      '[data-bind="in"]': inputNode,
    });

    el.updateTitle('First', '10');
    assert.equal(getHtmlWrites(), 1);
    assert.equal(titleNode.textContent, 'First');
    assert.equal(inputNode.value, '10');

    shadow.activeElement = inputNode;
    el.updateTitle('Second', '99');
    assert.equal(getHtmlWrites(), 1, 'PatchableElement must not rewrite innerHTML on subsequent updates');
    assert.equal(titleNode.textContent, 'Second');
    assert.equal(inputNode.value, '10', 'Active input must not be clobbered mid-interaction');

    shadow.activeElement = null;
    el.updateTitle('Third', '42');
    assert.equal(inputNode.value, '42');
  });

  it('should keep <sbc-slider> mounted in-place, preserve zero values, and emit input + change events', () => {
    const slider = new SbcSlider();
    const headNode = createFakeNode('DIV');
    const labelNode = createFakeNode('SPAN');
    const readoutNode = createFakeNode('SPAN');
    const inputNode = createFakeNode('INPUT');
    const { emitted, getHtmlWrites } = attachFakeShadow(slider, {
      '[data-bind="head"]': headNode,
      '[data-bind="label"]': labelNode,
      '[data-bind="readout"]': readoutNode,
      'input[data-bind="input"]': inputNode,
    });

    slider.min = 0;
    slider.max = 65535;
    slider.step = 500;
    slider.label = 'Window Level';
    slider.value = 0;

    assert.equal(getHtmlWrites(), 1, '<sbc-slider> must mount Shadow DOM strictly once');
    assert.equal(slider.value, 0, '<sbc-slider> must preserve 0 without falsy fallback snapping');
    assert.equal(readoutNode.textContent, '0');
    assert.equal(inputNode.value, '0');

    inputNode.value = '0';
    inputNode.dispatch('input');
    inputNode.value = '26000';
    inputNode.dispatch('change');

    assert.equal(emitted.length, 2);
    assert.equal(emitted[0]?.type, 'sbc-slider-input');
    assert.equal(emitted[0]?.detail?.value, 0);
    assert.equal(emitted[1]?.type, 'sbc-slider-change');
    assert.equal(emitted[1]?.detail?.value, 26000);
    assert.equal(getHtmlWrites(), 1, 'Slider interaction must never wipe Shadow DOM');
  });

  it('[Tier-3 Cross-Feature] should reset TV deviceContext when scrubbing 0->1 scale after a TV preset', () => {
    const attrs = new Map<string, string>();
    const target = {
      clientWidth: 1280,
      clientHeight: 720,
      setAttribute: (k: string, v: string) => { attrs.set(k, v); },
    };
    const ctrl = bindContainerDisplayMatrix(target, { targetId: 'desktop-web', clientClass: 'browser', inputMode: 'pointer' });
    const inspector = new SbcLayoutInspector();
    inspector.attachController(ctrl);

    const tvLayout = inspector.applyPreset('tv-1080p');
    assert.equal(tvLayout?.mode, 'tv-10ft');

    const mobileScrub = inspector.setScale(0.08);
    assert.equal(mobileScrub?.mode, 'mobile-compact', 'Scrubbing scale to 0.08 after TV preset must enter mobile-compact');
    assert.equal(attrs.get('data-layout-mode'), 'mobile-compact');

    const wideScrub = inspector.setScale(0.9);
    assert.equal(wideScrub?.mode, 'desktop-wide', 'Scrubbing scale to 0.90 after TV preset must enter desktop-wide');

    const strictBack = inspector.setStrictBinding(true);
    assert.equal(strictBack?.mode, 'desktop-standard');
    ctrl.disconnect();
  });

  it('should define dark + light semantic tint/border/track tokens and forbid bare rgba(255,255,255,...) in UI packages', () => {
    const darkVars = themeToCssVariables(MIDNIGHT_CINEMA_THEME);
    for (const token of ['--sbc-tint-subtle', '--sbc-tint-hover', '--sbc-border-hover', '--sbc-track-bg', '--sbc-scrollbar-thumb']) {
      assert.ok(darkVars[token], `Dark theme must define ${token}`);
      assert.ok(LIGHT_THEME_CSS_VARIABLES[token], `Light theme must define ${token}`);
    }

    const packagesDir = path.resolve(import.meta.dirname, '../../..');
    const uiDirs = ['ui-kit', 'ui-player', 'ui-catalog', 'ui-ecosystem'];
    const offenders: string[] = [];

    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (!['node_modules', 'dist', '__tests__', 'coverage'].includes(entry.name)) walk(full);
          continue;
        }
        if (!entry.name.endsWith('.ts')) continue;
        const rel = path.relative(packagesDir, full).replace(/\\/g, '/');
        if (rel.startsWith('ui-kit/src/theme/') || rel === 'ui-kit/src/tokens.ts') continue;

        const text = fs.readFileSync(full, 'utf8');
        const regex = /rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*[\d.]+\s*\)/g;
        let match: RegExpExecArray | null;
        while ((match = regex.exec(text)) !== null) {
          const before = text.slice(Math.max(0, match.index - 55), match.index);
          const isTokenFallback = /var\(--sbc-[^)]*,\s*$/.test(before) || /var\(--sbc-[^)]*,\s*inset 0 1px 0\s*$/.test(before);
          if (!isTokenFallback) offenders.push(`${rel}:${match.index}`);
        }
      }
    };

    for (const d of uiDirs) walk(path.join(packagesDir, d, 'src'));
    assert.deepEqual(offenders, [], `Found bare un-tokenized rgba(255,255,255,...) literals: ${offenders.join(', ')}`);
  });
});
