import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';
import type { TizenAvPlayListener } from '@openwebclient/media-shaka/driver/index';
import {
  SbcAccountMigration,
  SbcCatalogFilterBar,
  SbcCommunityPanel,
  SbcCustomLists,
  SbcReleaseCalendar,
  SbcTrailerPreview,
  computeContrastRatio,
  createConsentManager,
  createConsoleStoreDriver,
  createEventBus,
  createFairPlayController,
  createIapBillingAdapter,
  createImaSdkAdapter,
  createObservabilitySinks,
  createOfflineLicenseManager,
  createOmidViewabilityAdapter,
  createPersistedStorage,
  createTizenAvPlayDriver,
  createTizenBillingDriver,
  createTruexAdAdapter,
  createWebOsBillingDriver,
  extractFairPlayContentId,
  generateServiceWorkerSource,
  parseVmapXml,
  renderSsrDocument,
  resolveHdcpResolutionCap,
  runA11yAudit,
} from '../../../../dist-lib/index.js';

describe('OTT Client App Parity — Ads, Consent, Observability, DRM, OEM Billing, Web UX, SW/SSR & WCAG', () => {
  it('parses VMAP 1.0 multi-break XML in pre/mid/post order and bridges IMA, OMID, and TrueX', async () => {
    const xml = `<vmap:VMAP version="1.0">
      <vmap:AdBreak breakId="post" breakType="linear" timeOffset="end"><vmap:AdSource><vmap:AdTagURI><![CDATA[https://ads.example/post.xml]]></vmap:AdTagURI></vmap:AdSource></vmap:AdBreak>
      <vmap:AdBreak breakId="mid" breakType="linear" timeOffset="00:10:00"><vmap:AdSource><vmap:AdTagURI>https://ads.example/mid.xml</vmap:AdTagURI></vmap:AdSource></vmap:AdBreak>
      <vmap:AdBreak breakId="pre" breakType="linear" timeOffset="start"><vmap:AdSource><vmap:AdTagURI>https://ads.example/pre.xml</vmap:AdTagURI></vmap:AdSource></vmap:AdBreak>
    </vmap:VMAP>`;
    const parsed = parseVmapXml(xml);
    assert.deepEqual(parsed.breaks.map((b) => b.position), ['pre-roll', 'mid-roll', 'post-roll']);
    assert.equal(parsed.breaks[1]?.offsetSec, 600);

    const imaTags: string[] = [];
    const ima = createImaSdkAdapter({ adsLoader: { requestAds: (req) => imaTags.push(req.adTagUrl) } });
    assert.equal(ima.mode, 'google-ima');
    assert.equal(ima.requestAdTag('https://ads.example/pre.xml').requested, true);
    assert.equal(imaTags.length, 1);

    const omid = createOmidViewabilityAdapter();
    omid.start('https://watch.example/1');
    omid.impression();
    omid.quartile('midpoint');
    omid.finish();
    assert.deepEqual(omid.getEvents(), ['session:start', 'impression', 'quartile:midpoint', 'session:finish']);

    const truex = createTruexAdAdapter({
      client: { async requestInteractiveAd() { return { optedIn: true, earnedCredit: true }; } },
    });
    const offer = await truex.offerInteractiveOptIn('https://truex.example/cfg');
    assert.equal(offer.skipLinearPod, true);
  });

  it('enforces IAB TCF v2.2 / OneTrust consent and gates Sentry, Datadog, Mux & Segment sinks', async () => {
    const bus = createEventBus();
    const consent = createConsentManager({
      eventBus: bus,
      oneTrust: { OptanonActiveGroups: ',C0001,C0002,' },
      tcfApi: (_cmd, _v, cb) => cb({ gdprApplies: true, tcString: 'CP123', purpose: { consents: { '7': true, '3': false } } }, true),
    });
    const snap = await consent.syncFromCmp();
    assert.equal(snap.tcString, 'CP123');
    assert.equal(consent.canTrack('analytics'), true);
    assert.equal(consent.canTrack('advertising'), false);

    const seen = { dd: 0, mux: 0, seg: 0, sentry: 0 };
    const sinks = createObservabilitySinks({
      consentManager: consent,
      datadogRum: { addAction: () => { seen.dd += 1; }, addError: () => {} },
      muxData: { emit: () => { seen.mux += 1; } },
      segment: { track: () => { seen.seg += 1; }, identify: () => {} },
      sentry: { captureException: () => { seen.sentry += 1; }, addBreadcrumb: () => {} },
    });
    sinks.telemetrySink({
      eventName: 'playback:start',
      timestamp: Date.now(),
      sessionId: 'sess-1',
      targetId: 'desktop-web',
      clientClass: 'browser',
      context: {},
      properties: {},
    });
    assert.equal(seen.dd, 1);
    assert.equal(seen.mux, 1);
    assert.equal(seen.seg, 1);

    consent.setCategoryConsent('analytics', false);
    sinks.telemetrySink({
      eventName: 'playback:end',
      timestamp: Date.now(),
      sessionId: 'sess-1',
      targetId: 'desktop-web',
      clientClass: 'browser',
      context: {},
      properties: {},
    });
    assert.equal(seen.dd, 1);
    sinks.captureError(new Error('fatal'));
    assert.equal(seen.sentry, 1);
  });

  it('handles FairPlay SPC/CKC, HDCP 2.2->1.4 caps, offline persistent DRM licenses & Tizen AVPlay driver', async () => {
    assert.equal(extractFairPlayContentId('skd://asset-99'), 'asset-99');
    assert.equal(resolveHdcpResolutionCap('hdcp-2.2').maxHeight, 2160);
    assert.equal(resolveHdcpResolutionCap('hdcp-1.4').downgraded, true);
    assert.equal(resolveHdcpResolutionCap('hdcp-1.4').maxHeight, 1080);

    const fp = createFairPlayController({
      certificateUrl: 'https://drm.example/cert',
      licenseUrl: 'https://drm.example/ckc',
      fetchImpl: async () => ({ ok: true, status: 200, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer }),
    });
    const cert = await fp.fetchAppCertificate();
    const ckc = await fp.exchangeSpcForCkc(new Uint8Array([9]), 'asset-99');
    assert.equal(cert.length, 3);
    assert.equal(ckc.length, 3);

    const offline = createOfflineLicenseManager({ storage: createPersistedStorage() });
    offline.saveLicense({ itemId: 'ep-1', sessionId: 'sess-1', keySystem: 'com.widevine.alpha', expiresAtMs: Date.now() + 60_000 });
    assert.equal(offline.getLicense('ep-1')?.sessionId, 'sess-1');
    assert.equal(offline.listActiveLicenses().length, 1);
    assert.equal(offline.revokeLicense('ep-1'), true);

    const bus = createEventBus();
    let avListener: TizenAvPlayListener | null = null;
    const getAvListener = (): TizenAvPlayListener | null => avListener;
    let ended = false;
    bus.on('avplay:ended', () => { ended = true; });
    const driver = createTizenAvPlayDriver({
      eventBus: bus,
      avplay: {
        open() {},
        setDisplayRect() {},
        setDrm() {},
        setListener(l) { avListener = l; },
        prepareAsync(ok) { ok(); },
        play() {},
        pause() {},
        seekTo() {},
        stop() {},
        close() {},
      },
    });
    await driver.load('https://cdn.example/master.mpd', { type: 'PLAYREADY', licenseServer: 'https://drm.example/pr' });
    const activeListener = getAvListener();
    assert.ok(activeListener);
    activeListener.oncurrentplaytime?.(45_000);
    assert.equal(driver.getCurrentTimeSec(), 45);
    activeListener.onstreamcompleted?.();
    assert.equal(ended, true);
    driver.destroy();
  });

  it('wires live Tizen, webOS, and Console OEM billing drivers into createIapBillingAdapter', async () => {
    const tizenBridge = createTizenBillingDriver({
      appId: 'app-1',
      billingApi: {
        getProductsList: (_a, _c, _ps, _pn, _cv, ok) => ok([{ ItemID: 'sku_plus', Price: '$7.99', CurrencyID: 'USD' }]),
        buyItem: (_a, _st, _j, ok) => ok({ PayResult: 'SUCCESS', InvoiceID: 'inv-tizen-1' }),
      },
    });
    const tizenIap = createIapBillingAdapter({ targetId: 'tizen', oemBridge: tizenBridge });
    const receipt = await tizenIap.purchasePlan({ planId: 'plus', trialDays: 14 });
    assert.equal(receipt.ok, true);
    assert.equal(receipt.transactionId, 'inv-tizen-1');

    const webOsBridge = createWebOsBillingDriver({
      appId: 'com.openclient.app',
      lunaService: {
        request: (_u, p) => p.onSuccess(p.method === 'requestPurchase' ? { purchaseId: 'lg-99' } : { products: [], purchases: [] }),
      },
    });
    const lgReceipt = await createIapBillingAdapter({ targetId: 'webos', oemBridge: webOsBridge }).purchasePlan({ planId: 'plus' });
    assert.equal(lgReceipt.transactionId, 'lg-99');

    const consoleBridge = createConsoleStoreDriver({
      storeSdk: {
        queryCatalog: async () => [{ sku: 'sku_plus', formattedPrice: '$9.99', currencyCode: 'USD' }],
        checkout: async () => ({ entitlementId: 'psn-42' }),
        listEntitlements: async () => [{ sku: 'sku_plus', entitlementId: 'psn-42' }],
      },
    });
    const psnReceipt = await createIapBillingAdapter({ targetId: 'playstation', oemBridge: consoleBridge }).purchasePlan({ planId: 'plus' });
    assert.equal(psnReceipt.transactionId, 'psn-42');
  });

  it('mounts all 6 consumer web & account migration Web Components cleanly', () => {
    const mig = mountComponent(SbcAccountMigration, { props: { mode: 'sso' } });
    mig.root.querySelector('[data-sso="apple"]')?.click();
    assert.equal(mig.dispatched[0]?.detail['provider'], 'apple');

    const cal = mountComponent(SbcReleaseCalendar, {
      props: { entries: [{ id: 'ep-1', day: 'Mon', timeLabel: '12:00', title: 'Star Drifters', episodeLabel: 'EP 4', isDub: true }] },
    });
    cal.root.querySelector('[data-remind="ep-1"]')?.click();
    assert.equal(cal.dispatched[0]?.detail['action'], 'remind');

    const filters = mountComponent(SbcCatalogFilterBar);
    filters.root.querySelector('#btn-reset')?.click();
    assert.equal(filters.dispatched[0]?.type, 'sbc-catalog-filter');

    const lists = mountComponent(SbcCustomLists, { props: { lists: [{ id: 'l1', name: 'Favorites', itemIds: ['a'] }] } });
    lists.root.querySelector('[data-open="l1"]')?.click();
    assert.equal(lists.dispatched[0]?.detail['listId'], 'l1');

    const comm = mountComponent(SbcCommunityPanel, {
      props: { itemId: 'ep-1', comments: [{ id: 'c1', author: 'Kai', body: 'Twist ending!', spoiler: true, rating: 5 }] },
    });
    comm.root.querySelector('[data-reveal="c1"]')?.click();
    assert.equal(comm.dispatched[0]?.detail['action'], 'reveal-spoiler');

    const trailer = mountComponent(SbcTrailerPreview, {
      props: { item: { itemId: 's1', title: 'Solaris', posterUrl: 'p.jpg', trailerUrl: 't.mp4' } },
    });
    trailer.root.querySelector('#btn-toggle')?.click();
    assert.equal(trailer.dispatched[0]?.detail['action'], 'start');
    trailer.el.disconnectedCallback();
  });

  it('generates offline Service Worker, XSS-safe SSR HTML, and runs WCAG 2.1 AA audit', () => {
    const sw = generateServiceWorkerSource({ cacheVersion: '2026.12.14', precacheUrls: ['./', './index.html'] });
    assert.match(sw, /openclient-shell-2026\.12\.14/);
    assert.match(sw, /caches\.open/);

    const html = renderSsrDocument({
      basePath: '/previews/pr-7',
      seo: { title: 'Watch Solaris', description: 'Sci-fi series', canonicalUrl: 'https://watch.example/watch/1', ogType: 'video.tv_show' },
      bodyHtml: '<main><h1>Solaris</h1></main>',
      initialState: { xss: '</script><script>alert(1)</script>' },
      themeCss: ':root{--sbc-bg:#0d1117}',
    });
    assert.match(html, /<base href="\/previews\/pr-7\/" \/>/);
    assert.ok(!html.includes('</script><script>alert(1)</script>'));
    assert.match(html, /application\/ld\+json/);

    assert.ok(computeContrastRatio('#f1f5f9', '#0f172a') >= 12);
    const badDoc = {
      tagName: 'DIV',
      querySelectorAll: () => [
        { tagName: 'IMG', getAttribute: () => null },
        { tagName: 'BUTTON', textContent: '   ', getAttribute: () => null },
      ],
    };
    const report = runA11yAudit(badDoc, { requireMainLandmark: true });
    assert.equal(report.passed, false);
    assert.equal(report.violations.length, 3);
  });
});
