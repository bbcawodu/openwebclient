import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  COMPONENT_REGISTRY,
  buildSrcSet,
  createEventBus,
  createPersistedStorage,
  createPwaManager,
  createSeoMetadataManager,
  installAutomationBridge,
} from '../../../../dist-lib/index.js';

describe('P3 Web Parity (Storage, PWA, SEO, Responsive Image) & QA Tooling (DevTools, Automation)', () => {
  it('persists schema-versioned slices with TTL expiration and survives quota/storage errors', () => {
    let nowMs = 10_000;
    const store = createPersistedStorage({ namespace: 'test', schemaVersion: 2, now: () => nowMs });
    assert.equal(store.set('settings', { closedCaptions: true, locale: 'ja-JP' }, { ttlMs: 5000 }), true);
    assert.deepEqual(store.hydrateSlice('settings', { closedCaptions: false, volume: 1 }), {
      closedCaptions: true,
      locale: 'ja-JP',
      volume: 1,
    });

    // After TTL -> expires cleanly to defaults
    nowMs += 6000;
    assert.deepEqual(store.get('settings', { fallback: true }), { fallback: true });

    // Throwing backend (private browsing quota error) never crashes
    const broken = createPersistedStorage({
      backend: {
        getItem() { throw new Error('SecurityError'); },
        setItem() { throw new Error('QuotaExceededError'); },
        removeItem() { throw new Error('SecurityError'); },
      },
    });
    assert.equal(broken.set('k', 'v'), false);
    assert.equal(broken.get('k', 'safe'), 'safe');
  });

  it('registers PWA service worker, detects updates, posts SKIP_WAITING, and builds offline shell manifest', async () => {
    const bus = createEventBus();
    const events: string[] = [];
    bus.on('pwa:registered', () => events.push('registered'));
    bus.on('pwa:update-ready', () => events.push('update-ready'));
    bus.on('pwa:update-applied', () => events.push('update-applied'));

    let posted: unknown = null;
    let updateCalled = false;
    const pwa = createPwaManager({
      scriptUrl: './sw.js',
      scope: './',
      eventBus: bus,
      serviceWorker: {
        async register() {
          return {
            waiting: { postMessage(msg) { posted = msg; } },
            async update() { updateCalled = true; },
          };
        },
      },
    });

    assert.equal(pwa.supported, true);
    const reg = await pwa.register();
    assert.equal(reg.registered, true);
    assert.equal(await pwa.checkForUpdate(), true);
    assert.equal(updateCalled, true);
    assert.equal(pwa.applyUpdate(), true);
    assert.deepEqual(posted, { type: 'SKIP_WAITING' });
    assert.deepEqual(events, ['update-ready', 'registered', 'update-applied']);

    const manifest = pwa.buildOfflineShellManifest({ version: '1.2.3', assets: ['./assets/app.js'] });
    assert.equal(manifest.cacheName, 'openclient-shell-1.2.3');
    assert.ok(manifest.precacheUrls.includes('./version.json'));
    assert.ok(manifest.precacheUrls.includes('./assets/app.js'));
  });

  it('applies SEO metadata to document and renders XSS-safe SSR head tags + JSON-LD', () => {
    const created: unknown[] = [];
    const fakeDoc = {
      title: '',
      head: {
        querySelector: () => null,
        appendChild(node: unknown) { created.push(node); },
      },
      createElement(tag: string) {
        const attrs: Record<string, string> = {};
        return {
          tag,
          attrs,
          textContent: null,
          setAttribute(k: string, v: string) { attrs[k] = v; },
        };
      },
    };
    const seo = createSeoMetadataManager({ siteName: 'OpenClient Media', doc: fakeDoc });
    seo.apply({
      title: 'Episode 1',
      description: 'Watch Episode 1 in 4K',
      canonicalUrl: 'https://media.example.com/watch/ep-1',
      imageUrl: 'https://cdn.example.com/ep-1.jpg',
      ogType: 'video.episode',
    });
    assert.equal(fakeDoc.title, 'Episode 1 · OpenClient Media');
    assert.ok(
      created.some((el) => {
        const attrs = el && typeof el === 'object' ? Reflect.get(el, 'attrs') : undefined;
        return Boolean(attrs && typeof attrs === 'object' && Reflect.get(attrs, 'rel') === 'canonical');
      }),
    );

    const ssrHtml = seo.renderHeadHtml({
      title: 'Episode 1',
      description: 'Action & Adventure',
      jsonLd: { '@type': 'VideoObject', name: 'Ep </script> 1' },
    });
    assert.ok(ssrHtml.includes('<title>Episode 1 · OpenClient Media</title>'));
    assert.ok(ssrHtml.includes('application/ld+json'));
    assert.equal(ssrHtml.includes('</script> 1'), false);
  });

  it('builds responsive image srcset, registers all 33 Web Components, and exposes opt-in automation bridge', () => {
    const srcset = buildSrcSet('https://cdn.example.com/poster.jpg', [320, 640], 'avif');
    assert.equal(
      srcset,
      'https://cdn.example.com/poster.jpg?w=320&fm=avif 320w, https://cdn.example.com/poster.jpg?w=640&fm=avif 640w',
    );
    assert.ok(Object.keys(COMPONENT_REGISTRY).length >= 33);
    assert.ok('sbc-responsive-image' in COMPONENT_REGISTRY);
    assert.ok('sbc-devtools-overlay' in COMPONENT_REGISTRY);

    const host: Record<string, unknown> = {};
    const { api, uninstall } = installAutomationBridge({
      runtimeGlobal: host,
      target: {
        getRoute: () => '/browse',
        getFocusedId: () => 'card-3',
        getPlaybackMetrics: () => ({ bitrateKbps: 6500 }),
        getFeatureFlags: () => ({ skipIntro: true }),
        dispatchRemoteKey: (k) => ({ handled: k }),
      },
    });
    assert.equal(host.__OPENCLIENT_AUTOMATION__, api);
    assert.equal(api?.getDiagnosticsSnapshot().route, '/browse');
    assert.deepEqual(api?.dispatchRemoteKey('ArrowRight'), { handled: 'ArrowRight' });
    uninstall();
    assert.equal('__OPENCLIENT_AUTOMATION__' in host, false);
  });
});
