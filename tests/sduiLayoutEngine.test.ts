import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_SDUI_TAG_ALLOWLIST,
  SbcSduiPage,
  buildSafeSduiTagAllowlist,
  createExperimentEngine,
  createFeatureFlags,
  createPersistedStorage,
  createSduiLayoutClient,
  resolveSduiSections,
  sanitizeSduiProps,
  validateSduiDocument,
  type SduiPageDocument,
  type StorageBackendLike,
} from '../dist-lib/index.js';
import { mountComponent } from './helpers/domTestHarness.ts';

function createMemoryStorageBackend(): StorageBackendLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => { map.set(k, v); },
    removeItem: (k) => { map.delete(k); },
  };
}

interface SyntheticDomNode {
  tagName: string;
  attrs: Map<string, string>;
  children: SyntheticDomNode[];
  textContent: string;
  listeners: Map<string, Array<(ev: unknown) => void>>;
  props: Record<string, unknown>;
  readonly firstChild: SyntheticDomNode | null;
  setAttribute(k: string, v: string): void;
  getAttribute(k: string): string | null;
  appendChild(child: SyntheticDomNode): SyntheticDomNode;
  removeChild(child: SyntheticDomNode): SyntheticDomNode;
  addEventListener(type: string, fn: (ev: unknown) => void): void;
  dispatchEvent(ev: { type: string; detail?: unknown }): boolean;
}

function createSyntheticNode(tagName: string): SyntheticDomNode {
  const node: SyntheticDomNode = {
    tagName: tagName.toLowerCase(),
    attrs: new Map(),
    children: [],
    textContent: '',
    listeners: new Map(),
    props: {},
    get firstChild() { return node.children[0] ?? null; },
    setAttribute(k: string, v: string) { node.attrs.set(k, String(v)); },
    getAttribute(k: string) { return node.attrs.get(k) ?? null; },
    appendChild(child: SyntheticDomNode) { node.children.push(child); return child; },
    removeChild(child: SyntheticDomNode) {
      const idx = node.children.indexOf(child);
      if (idx >= 0) node.children.splice(idx, 1);
      return child;
    },
    addEventListener(type: string, fn: (ev: unknown) => void) {
      const list = node.listeners.get(type) ?? [];
      list.push(fn);
      node.listeners.set(type, list);
    },
    dispatchEvent(ev: { type: string; detail?: unknown }) {
      for (const fn of node.listeners.get(ev.type) ?? []) fn(ev);
      return true;
    },
  };
  return node;
}

function mountSduiPageWithRealDom() {
  const el = new SbcSduiPage();
  const shadow = createSyntheticNode('#shadow-root');
  const dispatched: Array<{ type: string; detail: Record<string, unknown> }> = [];
  const syntheticDoc = { createElement: (tag: string) => createSyntheticNode(tag) };

  Reflect.set(el, 'ownerDocument', syntheticDoc);
  Reflect.set(el, 'shadowRoot', null);
  Reflect.set(el, 'attachShadow', () => {
    Reflect.set(el, 'shadowRoot', shadow);
    return shadow;
  });
  Reflect.set(el, 'dispatchEvent', (ev: { type: string; detail?: Record<string, unknown> }) => {
    dispatched.push({ type: ev.type, detail: ev.detail ?? {} });
    return true;
  });

  return { el, shadow, dispatched };
}

const SAMPLE_DOC_V1: SduiPageDocument = {
  schemaVersion: 1,
  layoutId: 'home-spring',
  etag: '"v1-abc"',
  ttlSeconds: 60,
  sections: [
    {
      id: 'hero-slot',
      componentType: 'hero',
      props: { title: 'Featured Premier', fullBleed: true, priority: 1 },
      actions: {
        play: { type: 'play', target: '/watch/ep-1', payload: { itemId: 'ep-1' } },
        details: { type: 'navigate', target: '/items/ep-1' },
      },
    },
    {
      id: 'rail-cw',
      componentType: 'continue-watching',
      props: { titleText: 'Continue Watching', items: [{ id: 'a1', title: 'Ep 1' }] },
      actions: { select: { type: 'navigate', target: '/watch/a1' } },
    },
    {
      id: 'rail-trending',
      componentType: 'recycler-rail',
      props: { titleText: 'Trending Now' },
    },
  ],
};

describe('Server-Driven UI (SDUI) Layout Engine (#27)', () => {
  describe('validateSduiDocument & sanitizeSduiProps', () => {
    it('should validate well-formed documents and reject malformed schemas with descriptive errors', () => {
      const ok = validateSduiDocument(SAMPLE_DOC_V1);
      assert.equal(ok.ok, true);
      if (ok.ok) {
        assert.equal(ok.document.layoutId, 'home-spring');
        assert.equal(ok.document.sections.length, 3);
      }

      assert.equal(validateSduiDocument(null).ok, false);
      assert.equal(validateSduiDocument({ schemaVersion: 99, layoutId: 'x', etag: '1', sections: [] }).ok, false);
      assert.equal(validateSduiDocument({ schemaVersion: 1, layoutId: '', etag: '', sections: 'bad' }).ok, false);
      assert.equal(
        validateSduiDocument({ schemaVersion: 1, layoutId: 'x', etag: '1', sections: [{ id: '', componentType: '' }] }).ok,
        false,
      );

      // Deeply nested fallback chain (> 4) rejected
      const deep = {
        id: 'd0',
        componentType: 'x',
        fallbackSection: {
          id: 'd1',
          componentType: 'x',
          fallbackSection: {
            id: 'd2',
            componentType: 'x',
            fallbackSection: {
              id: 'd3',
              componentType: 'x',
              fallbackSection: {
                id: 'd4',
                componentType: 'x',
                fallbackSection: { id: 'd5', componentType: 'carousel' },
              },
            },
          },
        },
      };
      const deepRes = validateSduiDocument({ schemaVersion: 1, layoutId: 'deep', etag: 'e', sections: [deep] });
      assert.equal(deepRes.ok, false);
    });

    it('should strip prototype pollution keys, on* handlers, raw HTML sinks, and XSS URLs', () => {
      const malicious = JSON.parse(
        '{"__proto__":{"polluted":true},"constructor":"bad","prototype":"bad","innerHTML":"<img src=x>","outerHTML":"<svg>","srcdoc":"<b>x</b>","onclick":"alert(1)","onError":"evil()","href":"javascript:alert(1)","trick":" \\tjava\\nscript:alert(2)","vbs":"vbscript:msgbox(1)","dataHtml":"data:text/html,<script>x</script>","safeUrl":"https://cdn.example.com/poster.jpg","nested":{"onmouseover":"bad","ok":42,"urls":["https://ok.test","javascript:void(0)"]}}',
      ) as Record<string, unknown>;

      const clean = sanitizeSduiProps(malicious);
      assert.equal('polluted' in ({} as Record<string, unknown>), false);
      assert.equal(Object.prototype.hasOwnProperty.call(clean, '__proto__'), false);
      assert.equal(Object.prototype.hasOwnProperty.call(clean, 'constructor'), false);
      assert.equal(Object.prototype.hasOwnProperty.call(clean, 'innerHTML'), false);
      assert.equal(Object.prototype.hasOwnProperty.call(clean, 'outerHTML'), false);
      assert.equal(Object.prototype.hasOwnProperty.call(clean, 'srcdoc'), false);
      assert.equal(Object.prototype.hasOwnProperty.call(clean, 'onclick'), false);
      assert.equal(Object.prototype.hasOwnProperty.call(clean, 'onError'), false);
      assert.equal(clean.href, undefined);
      assert.equal(clean.trick, undefined);
      assert.equal(clean.vbs, undefined);
      assert.equal(clean.dataHtml, undefined);
      assert.equal(clean.safeUrl, 'https://cdn.example.com/poster.jpg');
      assert.deepEqual(clean.nested, { ok: 42, urls: ['https://ok.test'] });

      // Non-finite numbers and functions stripped cleanly
      const edge = sanitizeSduiProps({ badNum: Number.NaN, inf: Number.POSITIVE_INFINITY, fn: () => {}, ok: null });
      assert.deepEqual(edge, { ok: null });
    });

    it('should block arbitrary HTML tags in custom tag allowlists and only allow sbc-* Custom Elements', () => {
      const safe = buildSafeSduiTagAllowlist({
        hero: 'sbc-hero',
        xssScript: 'script',
        xssFrame: 'iframe',
        xssObj: 'object',
        plainDiv: 'div',
        customRail: 'SBC-RECYCLER-RAIL',
      });
      assert.equal(safe.hero, 'sbc-hero');
      assert.equal(safe.customRail, 'sbc-recycler-rail');
      assert.equal(safe.xssScript, undefined);
      assert.equal(safe.xssFrame, undefined);
      assert.equal(safe.xssObj, undefined);
      assert.equal(safe.plainDiv, undefined);
    });
  });

  describe('resolveSduiSections (capabilities, kill-switches, bandits, forward-compatible fallbacks)', () => {
    it('should filter sections by DeviceContext clientClass, capabilities, and lowMemoryMode', () => {
      const doc: SduiPageDocument = {
        schemaVersion: 1,
        layoutId: 'cap-layout',
        etag: '"cap-1"',
        sections: [
          { id: 'tv-only', componentType: 'carousel', visibilityRules: { clientClasses: ['smart-tv'] } },
          { id: 'no-tv', componentType: 'banner', visibilityRules: { excludeClientClasses: ['smart-tv'] } },
          { id: 'hdr-rail', componentType: 'carousel', visibilityRules: { requiredCapabilities: ['hdr10', 'atmos'] } },
          { id: 'heavy-hero', componentType: 'hero', visibilityRules: { disableOnLowMemory: true } },
        ],
      };

      // Low-RAM Smart TV (via DeviceContext videoCapabilityProfile shape)
      const tvRes = resolveSduiSections(doc, {
        capabilityContext: {
          clientClass: 'smart-tv',
          capabilities: ['hdr10'],
          videoCapabilityProfile: { lowMemoryMode: true },
        },
        allowedComponentTypes: DEFAULT_SDUI_TAG_ALLOWLIST,
      });
      assert.deepEqual(tvRes.sections.map((s) => s.id), ['tv-only']);
      assert.equal(tvRes.skippedCount, 3);
      assert.equal(tvRes.diagnostics.every((d) => d.reason === 'visibility-filtered'), true);

      // High-end console with Record<string, boolean> capabilities
      const consoleRes = resolveSduiSections(doc, {
        capabilityContext: {
          clientClass: 'console',
          capabilities: { hdr10: true, atmos: true },
          lowMemoryMode: false,
        },
        allowedComponentTypes: Object.keys(DEFAULT_SDUI_TAG_ALLOWLIST),
      });
      assert.deepEqual(consoleRes.sections.map((s) => s.id), ['no-tv', 'hdr-rail', 'heavy-hero']);
    });

    it('should degrade unknown future componentTypes to fallbackSection or skip safely', () => {
      const futureDoc: SduiPageDocument = {
        schemaVersion: 1,
        layoutId: 'future-2028',
        etag: '"f-2028"',
        sections: [
          {
            id: 'holo-slot',
            componentType: 'hologram-3d-stage-v2',
            fallbackSection: {
              id: 'holo-slot-fb',
              componentType: 'carousel',
              props: { titleText: 'Fallback Rail' },
            },
          },
          {
            id: 'unbacked-future',
            componentType: 'neural-widget-v9',
          },
          {
            id: 'deep-chain',
            componentType: 'future-a',
            fallbackSection: {
              id: 'deep-b',
              componentType: 'future-b',
              fallbackSection: { id: 'deep-c', componentType: 'carousel' },
            },
          },
        ],
      };

      const res = resolveSduiSections(futureDoc, {
        allowedComponentTypes: new Set(['hero', 'carousel']),
        maxFallbackDepth: 1,
      });

      assert.deepEqual(res.sections.map((s) => ({ id: s.id, ct: s.componentType, fb: s.usedFallback })), [
        { id: 'holo-slot-fb', ct: 'carousel', fb: true },
      ]);
      assert.equal(res.fallbackCount, 2);
      assert.equal(res.skippedCount, 2);
      assert.ok(res.diagnostics.some((d) => d.reason === 'unknown-component-fallback'));
      assert.ok(res.diagnostics.some((d) => d.reason === 'unknown-component-skipped'));
      assert.ok(res.diagnostics.some((d) => d.reason === 'fallback-depth-exceeded'));
    });

    it('should apply FeatureFlags kill-switches, Set/Record killSwitches, and ExperimentEngine bandit variants', () => {
      const flags = createFeatureFlags({ defaults: { 'sdui.promo': false, 'sdui.live': true } });
      const engine = createExperimentEngine();
      engine.registerExperiment({
        id: 'hero-exp',
        algorithm: 'deterministic-ab',
        arms: [{ id: 'cinema', weight: 100 }],
      });

      const doc: SduiPageDocument = {
        schemaVersion: 1,
        layoutId: 'exp-layout',
        etag: '"exp-1"',
        sections: [
          {
            id: 'hero-slot',
            componentType: 'hero',
            experimentKey: 'hero-exp',
            props: { title: 'Default Hero' },
            variants: {
              cinema: { props: { title: 'Cinema Bandit Hero', fullBleed: true } },
            },
          },
          {
            id: 'promo-slot',
            componentType: 'banner',
            killSwitchKey: 'sdui.promo',
            fallbackSection: { id: 'promo-safe', componentType: 'empty-state', props: { title: 'Safe Fallback' } },
          },
          {
            id: 'killed-no-fb',
            componentType: 'carousel',
            killSwitchKey: 'sdui.emergency',
          },
        ],
      };

      const res = resolveSduiSections(doc, {
        allowedComponentTypes: DEFAULT_SDUI_TAG_ALLOWLIST,
        featureFlags: flags,
        killSwitches: new Set(['sdui.emergency']),
        experimentEngine: engine,
        subjectId: 'viewer-7',
      });

      assert.equal(res.sections.length, 2);
      assert.equal(res.sections[0]?.props.title, 'Cinema Bandit Hero');
      assert.equal(res.sections[0]?.appliedVariantArm, 'cinema');
      assert.equal(res.sections[1]?.id, 'promo-safe');
      assert.equal(res.sections[1]?.usedFallback, true);
      assert.ok(res.diagnostics.some((d) => d.reason === 'bandit-variant-applied' && d.armId === 'cinema'));
      assert.ok(res.diagnostics.some((d) => d.reason === 'kill-switch-fallback'));
      assert.ok(res.diagnostics.some((d) => d.reason === 'kill-switched'));
    });
  });

  describe('createSduiLayoutClient (ETag 304, SWR persistence, offline fallback)', () => {
    it('should validate required endpointUrl and support ETag 304 + SWR + offline cache/static fallbacks', async () => {
      assert.throws(() => createSduiLayoutClient({ endpointUrl: '   ' }), TypeError);

      let clock = 1_000;
      const storage = createPersistedStorage({
        namespace: 'test-sdui',
        backend: createMemoryStorageBackend(),
        now: () => clock,
      });

      const seenHeaders: Array<Readonly<Record<string, string>> | undefined> = [];
      let mode: 'ok' | '304' | '500' | 'malformed' | 'offline' = 'ok';

      const client = createSduiLayoutClient({
        endpointUrl: 'https://api.example.com/v1/layouts/home',
        storage,
        now: () => clock,
        staticFallbackDocument: { ...SAMPLE_DOC_V1, layoutId: 'static-baked', etag: '"baked"' },
        fetchImpl: async (_url, init) => {
          seenHeaders.push(init?.headers);
          if (mode === 'offline') throw new Error('ECONNRESET');
          if (mode === '304') return { status: 304, ok: false, json: async () => null };
          if (mode === '500') return { status: 500, ok: false, json: async () => ({ error: 'boom' }) };
          if (mode === 'malformed') return { status: 200, ok: true, json: async () => ({ broken: true }) };
          return {
            status: 200,
            ok: true,
            headers: { ETag: '"v1-server"' },
            json: async () => SAMPLE_DOC_V1,
          };
        },
      });

      // Cold offline boot -> static fallback (never throws!)
      mode = 'offline';
      const coldOffline = await client.fetchLayout();
      assert.equal(coldOffline.ok, true);
      assert.equal(coldOffline.source, 'static-fallback');
      assert.equal(coldOffline.document?.layoutId, 'static-baked');

      // Live network fetch -> persists in storage
      mode = 'ok';
      const netRes = await client.fetchLayout();
      assert.equal(netRes.ok, true);
      assert.equal(netRes.source, 'network');
      assert.equal(netRes.etag, '"v1-server"');
      assert.equal(client.getCached()?.layoutId, 'home-spring');

      // Fresh cache hit within TTL -> zero network requests
      const callCountBefore = seenHeaders.length;
      clock += 10_000;
      const freshHit = await client.fetchLayout();
      assert.equal(freshHit.source, 'cache-swr');
      assert.equal(freshHit.stale, false);
      assert.equal(seenHeaders.length, callCountBefore);

      // Past TTL -> Stale-While-Revalidate + sends If-None-Match -> HTTP 304 refreshes cache
      clock += 70_000;
      mode = '304';
      const swrHit = await client.fetchLayout();
      assert.equal(swrHit.source, 'cache-swr');
      assert.equal(swrHit.stale, true);
      assert.ok(swrHit.revalidationPromise);
      const reval = await swrHit.revalidationPromise;
      assert.equal(reval.source, 'not-modified');
      assert.equal(reval.stale, false);
      assert.equal(seenHeaders[seenHeaders.length - 1]?.['If-None-Match'], '"v1-server"');

      // Server 500 or malformed JSON -> falls back to persisted last-known-good cache
      mode = '500';
      const errFallback = await client.fetchLayout({ forceNetwork: true });
      assert.equal(errFallback.ok, true);
      assert.equal(errFallback.source, 'cache-fallback');
      assert.equal(errFallback.document?.layoutId, 'home-spring');

      mode = 'malformed';
      const badFallback = await client.fetchLayout({ forceNetwork: true });
      assert.equal(badFallback.ok, true);
      assert.equal(badFallback.source, 'cache-fallback');

      client.clearCache();
      assert.equal(client.getCached(), null);
    });
  });

  describe('SbcSduiPage Web Component (<sbc-sdui-page>)', () => {
    it('should reorder rails, swap hero via JSON, mark data-focus-group for LRUD, and forward sbc-sdui-action', () => {
      const { el, shadow, dispatched } = mountSduiPageWithRealDom();
      el.document = SAMPLE_DOC_V1;

      const pageNode = shadow.children[1]!;
      assert.equal(pageNode.getAttribute('data-layout-id'), 'home-spring');
      assert.equal(pageNode.children.length, 3);
      assert.equal(pageNode.children[0]?.getAttribute('data-sdui-section-id'), 'hero-slot');
      assert.equal(pageNode.children[0]?.getAttribute('data-focus-group'), 'sdui-hero-slot');
      assert.equal(pageNode.children[0]?.children[0]?.tagName, 'sbc-hero');
      assert.equal(pageNode.children[1]?.children[0]?.tagName, 'sbc-carousel');
      assert.equal(pageNode.children[2]?.children[0]?.tagName, 'sbc-recycler-rail');

      // Dispatch child event -> forwarded as normalized sbc-sdui-action
      pageNode.children[0]?.children[0]?.dispatchEvent({ type: 'sbc-hero-action', detail: { action: 'play' } });
      const actionEv = dispatched.find((e) => e.type === 'sbc-sdui-action');
      assert.ok(actionEv);
      assert.equal(actionEv.detail.sectionId, 'hero-slot');
      assert.equal(actionEv.detail.actionKey, 'play');

      // Reorder rails & swap hero via new JSON document with ZERO client rebuild
      const reordered: SduiPageDocument = {
        ...SAMPLE_DOC_V1,
        etag: '"v2-reordered"',
        sections: [
          SAMPLE_DOC_V1.sections[2]!,
          {
            id: 'hero-promo',
            componentType: 'hero',
            props: { title: 'Winter Finale Hero' },
          },
          SAMPLE_DOC_V1.sections[1]!,
        ],
      };
      el.renderDocument(reordered);

      const updatedPage = shadow.children[1]!;
      assert.deepEqual(
        updatedPage.children.map((c) => c.getAttribute('data-sdui-section-id')),
        ['rail-trending', 'hero-promo', 'rail-cw'],
      );
      assert.equal(updatedPage.children[1]?.children[0]?.getAttribute('title'), 'Winter Finale Hero');
      const renderedEv = dispatched.filter((e) => e.type === 'sbc-sdui-rendered').pop();
      assert.equal(renderedEv?.detail.etag, '"v2-reordered"');
      assert.equal(renderedEv?.detail.renderedCount, 3);
    });

    it('should fall back to staticFallback on malformed input and render safely in SSR/mock shadow roots', () => {
      const mounted = mountComponent(SbcSduiPage, {
        props: {
          staticFallback: SAMPLE_DOC_V1,
          banditArms: { 'hero-test': 'alt' },
        },
      });

      const res = mounted.el.renderDocument({ invalid: true });
      assert.equal(res.layoutId, 'home-spring');
      assert.equal(mounted.el.getRenderedSections().length, 3);
      assert.ok(mounted.root.innerHTML.includes('data-focus-group="sdui-hero-slot"'));
      assert.ok(mounted.root.innerHTML.includes('<sbc-hero></sbc-hero>'));
      assert.equal(mounted.root.innerHTML.includes('<script'), false);

      const lastEv = mounted.dispatched[mounted.dispatched.length - 1];
      assert.equal(lastEv?.type, 'sbc-sdui-rendered');
      assert.equal(lastEv?.detail.usedStaticFallback, true);
    });
  });
});
