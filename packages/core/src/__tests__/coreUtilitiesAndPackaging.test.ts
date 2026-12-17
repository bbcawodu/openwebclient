import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  COMPONENT_PACKAGE_SPECS,
  buildComponentPackageManifest,
  createClientRouter,
  createConsentManager,
  createEventBus,
  createI18n,
  createPluginRegistry,
  createPwaManager,
  createSeoMetadataManager,
  generateServiceWorkerSource,
  renderSsrDocument,
  serializeInitialStateSafe,
} from '../../../../dist-lib/index.js';

function readProp(value: unknown, key: string): unknown {
  return value && typeof value === 'object' ? Reflect.get(value, key) : undefined;
}

describe('buildComponentPackageManifest (Packaging)', () => {
  describe('granular @openwebclient/* manifest generation', () => {
    it('should emit wildcard exports for domain packages, subpath exports for umbrella package, and optional registry publishConfig', () => {
      const domainSpec = COMPONENT_PACKAGE_SPECS.find((s) => s.source.type === 'domain');
      const umbrellaSpec = COMPONENT_PACKAGE_SPECS.find((s) => s.source.type === 'umbrella');
      assert.ok(domainSpec);
      assert.ok(umbrellaSpec);

      const domainPkg = buildComponentPackageManifest(domainSpec, '1.2.0', {
        registryUrl: 'https://npm.pkg.github.com',
        access: 'restricted',
      });
      assert.equal(domainPkg.version, '1.2.0');
      assert.ok(readProp(domainPkg.exports, './*'));
      assert.equal(readProp(domainPkg.publishConfig, 'registry'), 'https://npm.pkg.github.com');
      assert.equal(readProp(domainPkg.publishConfig, 'access'), 'restricted');

      const umbrellaPkg = buildComponentPackageManifest(umbrellaSpec, '1.2.0');
      assert.ok(readProp(umbrellaPkg.exports, './core'));
      assert.ok(readProp(umbrellaPkg.exports, './components'));
      assert.equal(readProp(umbrellaPkg.publishConfig, 'access'), 'public');
    });
  });
});

describe('createConsentManager (GDPR TCF v2.2 & CCPA / OneTrust)', () => {
  describe('category gating, CCPA Do-Not-Sell, and CMP sync', () => {
    it('should always permit necessary category, enforce CCPA opt-out on advertising, and sync OneTrust and TCF v2.2 payloads', async () => {
      const bus = createEventBus();
      const updates: unknown[] = [];
      bus.on('consent:updated', (snap) => updates.push(snap));

      const mgr = createConsentManager({
        eventBus: bus,
        oneTrust: { OptanonActiveGroups: ',C0001,C0002,C0004,' },
        tcfApi: (_cmd, _ver, cb) => {
          cb({ gdprApplies: true, tcString: 'CP_TCF_TOKEN', purpose: { consents: { '7': true, '5': false, '3': true } } }, true);
        },
      });

      assert.equal(mgr.canTrack('necessary'), true);
      mgr.setCategoryConsent('necessary', false);
      assert.equal(mgr.canTrack('necessary'), true);

      mgr.setCategoryConsent('analytics', false);
      assert.equal(mgr.canTrack('analytics'), false);

      await mgr.syncFromCmp();
      assert.equal(mgr.getSnapshot().gdprApplies, true);
      assert.equal(mgr.getSnapshot().tcString, 'CP_TCF_TOKEN');
      assert.equal(mgr.canTrack('analytics'), true);
      assert.equal(mgr.canTrack('personalization'), false);
      assert.equal(mgr.canTrack('advertising'), true);

      mgr.setCcpaDoNotSell(true);
      assert.equal(mgr.canTrack('advertising'), false);
      assert.ok(updates.length >= 3);
    });
  });
});

describe('SSR Renderer, Client Router, Plugin Registry & i18n Edge Cases', () => {
  describe('renderSsrDocument & serializeInitialStateSafe', () => {
    it('should normalize basePath, map VideoObject/TVSeries/WebSite JSON-LD types, and escape script-breaking characters', () => {
      const safe = serializeInitialStateSafe({ html: '</script>&\u2028\u2029' });
      assert.equal(safe.includes('</script>'), false);
      assert.ok(safe.includes('\\u003c'));

      const tvDoc = renderSsrDocument({
        basePath: '/previews/pr-9',
        lang: 'ar-SA',
        dir: 'rtl',
        seo: {
          title: 'Show "One"',
          description: 'Desc',
          canonicalUrl: 'https://example.com/show/1',
          imageUrl: 'https://example.com/poster.jpg',
          ogType: 'video.tv_show',
        },
        bodyHtml: '<main>Hi</main>',
        themeCss: ':root{--bg:#000}',
      });
      assert.ok(tvDoc.includes('<base href="/previews/pr-9/" />'));
      assert.ok(tvDoc.includes('"TVSeries"'));
      assert.ok(tvDoc.includes('id="openclient-ssr-theme"'));

      const epDoc = renderSsrDocument({
        basePath: '/',
        seo: { title: 'Ep 1', ogType: 'video.other' },
        bodyHtml: '',
      });
      assert.ok(epDoc.includes('"VideoObject"'));
    });
  });

  describe('createPluginRegistry, createClientRouter & createI18n', () => {
    it('should validate descriptors, replace duplicate plugins cleanly, catch destroy errors, and support destroyAll', () => {
      const bus = createEventBus();
      const reg = createPluginRegistry({ eventBus: bus });
      assert.throws(() => Reflect.apply(reg.register, reg, [null]), /must be an object/);
      assert.throws(() => Reflect.apply(reg.register, reg, [{ name: '' }]), /non-empty name/);
      assert.throws(() => Reflect.apply(reg.register, reg, [{ name: 'bad', install: null }]), /install\(\) function/);
      assert.throws(() => Reflect.apply(reg.register, reg, [{ name: 'bad', install() {}, destroy: 'nope' }]), /destroy must be a function/);

      let destroyed = 0;
      reg.register({ name: 'p1', install() {}, destroy() { destroyed += 1; } });
      reg.register({
        name: 'p1',
        install() {
          return () => {
            destroyed += 1;
            throw new Error('cleanup boom');
          };
        },
      });
      assert.equal(destroyed, 1);
      assert.deepEqual(reg.list(), ['p1']);
      assert.equal(reg.has('p1'), true);
      assert.equal(reg.unregister('missing'), false);
      reg.destroyAll();
      assert.equal(destroyed, 2);
      assert.equal(reg.has('p1'), false);
    });

    it('should interpolate i18n tokens, fall back to key when missing, and navigate in packaged hash mode', () => {
      const i18n = createI18n({
        locale: 'ar-SA',
        dictionaries: {
          'en-US': { greet: 'Hello {{name}}', 'items.one': '{{count}} item', 'items.other': '{{count}} items' },
          'ar-SA': { greet: 'Marhaba {{name}}' },
        },
      });
      assert.equal(i18n.getDirection(), 'rtl');
      assert.equal(i18n.t('greet', { name: 'Brad' }), 'Marhaba Brad');
      assert.equal(i18n.t('unknown.key'), 'unknown.key');
      assert.equal(i18n.tPlural('items', 1, { count: 1 }), '1 item');
      assert.equal(i18n.tPlural('items', 3, { count: 3 }), '3 items');
      i18n.registerDictionary('fr-FR', { greet: 'Bonjour {{name}}' });
      i18n.setLocale('fr-FR');
      assert.equal(i18n.t('greet', { name: 'Brad' }), 'Bonjour Brad');

      const router = createClientRouter({
        runtimeGlobal: {
          location: { protocol: 'file:', pathname: '/index.html', hash: '#/watch/ep-42?t=10', origin: 'null', href: 'file:///index.html' },
          history: { pushState() {}, replaceState() {} },
          addEventListener() {},
          removeEventListener() {},
        },
        routes: [
          { name: 'home', path: '/' },
          { name: 'watch', path: '/watch/:id' },
        ],
      });
      const initial = router.resolveCurrent();
      assert.equal(initial.matched?.name, 'watch');
      assert.equal(initial.params.id, 'ep-42');
      assert.equal(initial.query.t, '10');

      const nav = router.navigate('/watch/ep-99?t=25', { replace: true });
      assert.equal(nav.matched?.name, 'watch');
      assert.equal(nav.params.id, 'ep-99');
    });
  });

  describe('createPwaManager, createSeoMetadataManager & generateServiceWorkerScript', () => {
    it('should handle unsupported SW, registration failure, updatefound, waiting worker applyUpdate, and manifest generation', async () => {
      const unsupported = createPwaManager({ serviceWorker: null });
      assert.equal(unsupported.supported, false);
      assert.equal((await unsupported.register()).registered, false);
      assert.equal(await unsupported.checkForUpdate(), false);
      assert.equal(unsupported.applyUpdate(), false);

      const failing = createPwaManager({
        serviceWorker: {
          async register() { throw new Error('SW_BLOCKED'); },
        },
      });
      assert.equal((await failing.register()).reason, 'SW_BLOCKED');

      const bus = createEventBus();
      const events: string[] = [];
      bus.on('pwa:update-ready', () => events.push('ready'));
      bus.on('pwa:update-applied', () => events.push('applied'));
      let posted: unknown = null;
      let triggerUpdateFound: () => void = () => {
        assert.fail('updatefound listener was not registered');
      };
      const pwa = createPwaManager({
        eventBus: bus,
        serviceWorker: {
          async register() {
            return {
              waiting: { postMessage: (m) => { posted = m; } },
              update: async () => {},
              addEventListener: (_t, fn) => { triggerUpdateFound = fn; },
            };
          },
        },
      });
      assert.equal((await pwa.register()).registered, true);
      triggerUpdateFound();
      assert.equal(await pwa.checkForUpdate(), true);
      assert.equal(pwa.applyUpdate(), true);
      assert.deepEqual(posted, { type: 'SKIP_WAITING' });
      assert.ok(events.includes('ready') && events.includes('applied'));

      const manifest = pwa.buildOfflineShellManifest({ version: '2.0.0', assets: ['./app.js'] });
      assert.equal(manifest.cacheName, 'openclient-shell-2.0.0');
      assert.ok(manifest.precacheUrls.includes('./app.js'));

      const swScript = generateServiceWorkerSource({
        cacheVersion: 'v2',
        precacheUrls: [],
        apiPathPrefixes: ['/api/'],
        offlineFallbackUrl: './offline.html',
      });
      assert.ok(swScript.includes('openclient-shell-v2'));
      assert.ok(swScript.includes('./offline.html'));
    });

    it('should apply SEO meta tags to document head and render full head HTML including JSON-LD', () => {
      interface FakeSeoElement {
        tag: string;
        attrs: Record<string, string>;
        textContent: string | null;
        setAttribute(k: string, v: string): void;
      }
      const nodes = new Map<string, FakeSeoElement>();
      const fakeDoc = {
        title: '',
        createElement: (tag: string): FakeSeoElement => ({
          tag,
          attrs: {},
          textContent: null,
          setAttribute(k: string, v: string) { this.attrs[k] = v; },
        }),
        head: {
          querySelector: (sel: string): FakeSeoElement | null => nodes.get(sel) ?? null,
          appendChild: (node: unknown) => {
            const attrs = readProp(node, 'attrs');
            const rel = readProp(attrs, 'rel');
            const name = readProp(attrs, 'name');
            const property = readProp(attrs, 'property');
            const key = rel
              ? `link[rel="${String(rel)}"]`
              : `meta[${name ? 'name' : 'property'}="${String(name || property)}"]`;
            if (node && typeof node === 'object' && 'attrs' in node) {
              nodes.set(key, node as FakeSeoElement);
            }
          },
        },
      };
      const seo = createSeoMetadataManager({ siteName: 'OpenClient', doc: fakeDoc });
      assert.equal(seo.getCurrent(), null);

      const applied = seo.apply({
        title: 'Cosmos',
        description: 'Space documentary',
        canonicalUrl: 'https://openclient.example/cosmos',
        imageUrl: 'https://openclient.example/cosmos.jpg',
        ogType: 'video.tv_show',
      });
      assert.equal(applied.title, 'Cosmos · OpenClient');
      assert.equal(fakeDoc.title, 'Cosmos · OpenClient');
      assert.equal(seo.getCurrent()?.title, 'Cosmos · OpenClient');

      const html = seo.renderHeadHtml({
        title: 'Cosmos · OpenClient',
        description: 'Space documentary',
        canonicalUrl: 'https://openclient.example/cosmos',
        imageUrl: 'https://openclient.example/cosmos.jpg',
        jsonLd: { '@type': 'TVSeries', name: '<script>' },
      });
      assert.ok(html.includes('application/ld+json'));
      assert.equal(html.includes('<script>'), false);
    });
  });
});
