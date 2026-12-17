import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createJsonHttpClient, computeBackoffDelayMs, parseRetryAfterMs } from '../../../../dist-lib/backend/index.js';
import { createErrorManager, createEventBus, createNetworkMonitor, createPluginRegistry } from '../../../../dist-lib/core/index.js';
import {
  buildBifBuffer,
  createPalNonceAdapter,
  createQoeBeaconTransport,
  createSsaiTimeline,
  createStreamKeepAlivePlugin,
  parseBif,
  parseVastXml,
} from '../../../../dist-lib/media/index.js';
import {
  SbcEndSlate,
  SbcLiveCountdown,
  SbcVideoPlayer,
  computeLiveEventStatus,
  createBifThumbPreview,
} from '../../../../dist-lib/components/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

describe('P0 HTTP Middleware, Network Monitor & Batched QoE Transport', () => {
  it('deduplicates concurrent 401 refreshes (single-flight) and replays requests', async () => {
    let token = 'expired';
    let refreshCalls = 0;

    const request = createJsonHttpClient({
      origin: 'https://api.example.test',
      getHeaders: () => ({ authorization: `Bearer ${token}` }),
      onUnauthorized: async () => {
        refreshCalls += 1;
        await Promise.resolve();
        token = 'fresh';
        return true;
      },
      sleepImpl: async () => {},
      fetchImpl: async (url, init) => {
        if (init?.headers?.authorization !== 'Bearer fresh') {
          return { ok: false, status: 401, json: async () => ({}) };
        }
        return { ok: true, status: 200, json: async () => ({ ok: true, url }) };
      },
    });

    const [a, b, c] = await Promise.all([
      request('GET', '/one'),
      request('GET', '/two'),
      request('GET', '/three'),
    ]);
    assert.equal(refreshCalls, 1);
    assert.equal(a.ok, true);
    assert.equal(b.ok, true);
    assert.equal(c.ok, true);
  });

  it('retries 429/503 responses honoring Retry-After and exponential jitter backoff', async () => {
    assert.equal(parseRetryAfterMs('2'), 2000);
    assert.equal(computeBackoffDelayMs(1, { baseDelayMs: 100, rng: () => 0.5 }), 100);
    assert.equal(computeBackoffDelayMs(0, { retryAfterHeader: '1.5', maxDelayMs: 5000 }), 1500);

    let attempts = 0;
    const sleeps: number[] = [];
    const request = createJsonHttpClient({
      origin: 'https://api.example.test',
      maxRetries: 2,
      baseDelayMs: 100,
      rng: () => 1,
      sleepImpl: async (ms) => { sleeps.push(ms); },
      fetchImpl: async () => {
        attempts += 1;
        if (attempts === 1) {
          return { ok: false, status: 429, headers: { get: (k) => (k === 'retry-after' ? '0.5' : null) }, json: async () => ({}) };
        }
        if (attempts === 2) {
          return { ok: false, status: 503, json: async () => ({}) };
        }
        return { ok: true, status: 200, json: async () => ({ recovered: true }) };
      },
    });

    const data = await request('GET', '/catalog');
    assert.equal(data.recovered, true);
    assert.equal(attempts, 3);
    assert.deepEqual(sleeps, [500, 200]);
  });

  it('emits network:offline and network:online events with symmetric cleanup', () => {
    const eventBus = createEventBus();
    const events: Array<[string, unknown]> = [];
    eventBus.on('network:offline', (d) =>
      events.push(['offline', d && typeof d === 'object' ? Reflect.get(d, 'online') : undefined]),
    );
    eventBus.on('network:online', (d) =>
      events.push(['online', d && typeof d === 'object' ? Reflect.get(d, 'online') : undefined]),
    );

    const listeners = new Map<string, () => void>();
    const fakeWin = {
      addEventListener: (t: string, fn: () => void) => listeners.set(t, fn),
      removeEventListener: (t: string) => listeners.delete(t),
    };
    const monitor = createNetworkMonitor({ eventBus, windowRef: fakeWin, navigatorRef: { onLine: true } });
    assert.equal(monitor.isOnline(), true);

    listeners.get('offline')?.();
    assert.equal(monitor.isOnline(), false);
    listeners.get('online')?.();
    assert.equal(monitor.isOnline(), true);
    assert.deepEqual(events, [['offline', false], ['online', true]]);

    monitor.destroy();
    assert.equal(listeners.size, 0);
  });

  it('batches QoE beacons, retries failed POSTs, and flushes via sendBeacon on unload', async () => {
    const eventBus = createEventBus();
    const posted: Array<{ events: unknown[] }> = [];
    const beaconed: Array<{ url: string; body: unknown }> = [];
    let failFirst = true;

    const transport = createQoeBeaconTransport({
      endpointUrl: 'https://qoe.example.test/v1/beacons',
      batchSize: 2,
      flushIntervalMs: 0,
      maxRetries: 1,
      sleepImpl: async () => {},
      fetchImpl: async (_url, init) => {
        if (failFirst) { failFirst = false; return { ok: false, status: 503 }; }
        posted.push(JSON.parse(init?.body ?? '{}'));
        return { ok: true, status: 202 };
      },
      sendBeaconImpl: (url, body) => {
        beaconed.push({ url, body: JSON.parse(typeof body === 'string' ? body : '{}') });
        return true;
      },
      windowRef: null,
    });

    const registry = createPluginRegistry({ eventBus });
    registry.register(transport);
    eventBus.emit('playback:stall', { rebufferCount: 1 });
    assert.equal(transport.getPendingCount(), 1);
    eventBus.emit('playback:recovered', { rebufferCount: 1 });
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(posted.length, 1);
    assert.equal(posted[0]?.events.length, 2);

    transport.enqueue('drm:error', { code: 'DRM_1' });
    const res = await transport.flush({ useBeacon: true });
    assert.equal(res.sent, 1);
    assert.equal(beaconed.length, 1);
    registry.destroyAll();
  });
});

describe('P0 VAST XML, SSAI Timeline, PAL Nonce & Concurrent Stream Keep-Alive', () => {
  it('parses VAST 4.0 linear ads with CDATA, skipoffset, media files, and tracking beacons', () => {
    const xml = `<VAST version="4.0"><Ad id="ad-100"><InLine><AdTitle><![CDATA[Sponsor Spot]]></AdTitle>
      <Impression><![CDATA[https://ads.test/imp]]></Impression>
      <Creatives><Creative><Linear skipoffset="00:00:05"><Duration>00:00:30</Duration>
      <TrackingEvents><Tracking event="firstQuartile">https://ads.test/q1</Tracking><Tracking event="complete">https://ads.test/done</Tracking></TrackingEvents>
      <MediaFiles><MediaFile type="video/mp4" bitrate="2500" width="1280" height="720"><![CDATA[https://cdn.test/ad.mp4]]></MediaFile></MediaFiles>
      </Linear></Creative></Creatives></InLine></Ad></VAST>`;
    const parsed = parseVastXml(xml);
    assert.equal(parsed.version, '4.0');
    assert.equal(parsed.ads.length, 1);
    assert.equal(parsed.ads[0]?.durationSec, 30);
    assert.equal(parsed.ads[0]?.skippableAfterSec, 5);
    assert.equal(parsed.ads[0]?.impressions[0], 'https://ads.test/imp');
    assert.equal(parsed.ads[0]?.trackingEvents['firstQuartile']?.[0], 'https://ads.test/q1');
    assert.equal(parsed.ads[0]?.mediaFiles[0]?.bitrate, 2500);
    assert.equal(parsed.toAdPod('pod-1').ads[0]?.id, 'ad-100');
  });

  it('translates SSAI content <-> stream timestamps and blocks scrubbing past unwatched mid-rolls', () => {
    const tl = createSsaiTimeline([
      { id: 'pre', startSec: 0, endSec: 15 },
      { id: 'mid', startSec: 115, endSec: 145 },
    ]);
    assert.equal(tl.contentToStreamTime(0), 15);
    assert.equal(tl.contentToStreamTime(100), 145);
    assert.equal(tl.streamToContentTime(15), 0);
    assert.equal(tl.streamToContentTime(160), 115);
    assert.equal(tl.getContentDuration(345), 300);

    tl.markRangeWatched('pre');
    const blocked = tl.clampSeekOutsideAdBreak(50, 200);
    assert.equal(blocked.blockedByAd?.id, 'mid');
    assert.equal(blocked.streamSec, 115);

    tl.markRangeWatched('mid');
    const allowed = tl.clampSeekOutsideAdBreak(50, 200);
    assert.equal(allowed.blockedByAd, null);
    assert.equal(allowed.streamSec, 200);
  });

  it('generates Google PAL nonces via DI SDK and falls back gracefully when absent', async () => {
    const fallback = createPalNonceAdapter();
    const resFallback = await fallback.generateNonce({ descriptionUrl: 'https://watch.example.test' });
    assert.equal(resFallback.sdkBacked, false);
    assert.ok(resFallback.nonce.startsWith('pal-fallback-'));

    let started = false;
    const mockSdk = {
      NonceRequest: class { [key: string]: unknown; },
      ConsentSettings: class { [key: string]: unknown; },
      NonceLoader: class {
        async loadNonceManager() {
          return { getNonce: () => 'pal-real-nonce-99', sendPlaybackStart: () => { started = true; } };
        }
      },
    };
    const pal = createPalNonceAdapter({ palSdk: mockSdk });
    const resSdk = await pal.generateNonce({ descriptionUrl: 'https://watch.example.test', adWillAutoPlay: true });
    assert.equal(resSdk.sdkBacked, true);
    assert.equal(resSdk.nonce, 'pal-real-nonce-99');
    pal.sendPlaybackStart();
    assert.equal(started, true);
  });

  it('renews concurrent stream leases, surfaces 409 eviction as BEX error, and releases on stop', async () => {
    const eventBus = createEventBus();
    const errorManager = createErrorManager({ eventBus });
    const evictedEvents: unknown[] = [];
    const released: Array<string | null | undefined> = [];
    eventBus.on('playback:evicted', (d) => evictedEvents.push(d));

    let shouldEvict = false;
    const plugin = createStreamKeepAlivePlugin({
      intervalMs: 0,
      errorManager,
      windowRef: null,
      renewLease: async () => {
        if (shouldEvict) return { ok: false, evicted: true, reason: 'Limit exceeded' };
        return { ok: true, activeStreams: 1, maxConcurrentStreams: 4 };
      },
      releaseLease: async (args) => { released.push(args.itemId); },
    });

    const registry = createPluginRegistry({ eventBus });
    registry.register(plugin);
    eventBus.emit('playback:loaded', { itemId: 'ep-42', playbackInfo: { sessionToken: 'tok-1' } });
    const r1 = await plugin.tick();
    assert.equal(r1?.ok, true);
    assert.equal(plugin.getLeaseState().renewalCount, 1);

    shouldEvict = true;
    const r2 = await plugin.tick();
    assert.equal(r2?.evicted, true);
    assert.equal(evictedEvents.length, 1);

    eventBus.emit('playback:loaded', { itemId: 'ep-43' });
    eventBus.emit('playback:stopped', {});
    assert.deepEqual(released, ['ep-43']);
    registry.destroyAll();
  });
});

describe('P0 Visual BIF Preview, End Slate, Content Rating & Live Event Lifecycle', () => {
  it('creates and revokes JPEG ObjectURLs cleanly via createBifThumbPreview', () => {
    const bif = parseBif(
      buildBifBuffer([
        { timestampIndex: 0, data: new Uint8Array([0xff, 0xd8, 0x01]) },
        { timestampIndex: 10, data: new Uint8Array([0xff, 0xd8, 0x02]) },
      ]),
    );
    const preview = createBifThumbPreview();
    const u1 = preview.getFrameUrl(bif.getFrameAt(0));
    const u1Cached = preview.getFrameUrl(bif.getFrameAt(1));
    assert.equal(u1, u1Cached);
    const u2 = preview.getFrameUrl(bif.getFrameAt(10));
    assert.notEqual(u1, u2);
    preview.revoke();
    assert.equal(preview.getFrameUrl(null), null);
  });

  it('renders SbcEndSlate with pagination and emits sbc-endslate-action', () => {
    const { root, dispatched } = mountComponent(SbcEndSlate, {
      props: {
        endSlateData: {
          completedItem: { id: 'ep-1', title: 'Episode 1' },
          upNextItem: { id: 'ep-2', title: 'Episode 2' },
          countdownSec: 10,
          pageSize: 2,
          recommendations: [
            { id: 'rec-1', title: 'Rec 1' },
            { id: 'rec-2', title: 'Rec 2' },
            { id: 'rec-3', title: 'Rec 3' },
          ],
        },
      },
    });
    assert.ok(root.innerHTML.includes('Page 1 / 2'));
    root.querySelector('button[data-action="play-next"]')?.dispatchEvent({ type: 'click' });
    assert.equal(dispatched[0]?.detail['action'], 'play-next');
    const dispatchedItem = dispatched[0]?.detail['item'];
    assert.equal(dispatchedItem && typeof dispatchedItem === 'object' ? Reflect.get(dispatchedItem, 'id') : undefined, 'ep-2');
  });

  it('computes SbcLiveCountdown phases and emits sbc-live-ready and sbc-live-ended', () => {
    const ev = {
      id: 'live-1',
      title: 'Live Keynote',
      startsAtIso: '2026-12-14T20:00:00Z',
      endsAtIso: '2026-12-14T21:00:00Z',
    };
    assert.equal(computeLiveEventStatus(ev, Date.parse('2026-12-14T19:55:00Z')).phase, 'upcoming');
    assert.equal(computeLiveEventStatus(ev, Date.parse('2026-12-14T20:15:00Z')).phase, 'live');
    assert.equal(computeLiveEventStatus(ev, Date.parse('2026-12-14T21:05:00Z')).phase, 'ended');

    const { el, dispatched } = mountComponent(SbcLiveCountdown, {
      props: { eventInfo: ev, currentTimeMs: Date.parse('2026-12-14T20:05:00Z') },
    });
    assert.ok(dispatched.some((d) => d.type === 'sbc-live-ready'));
    el.currentTimeMs = Date.parse('2026-12-14T21:05:00Z');
    assert.ok(dispatched.some((d) => d.type === 'sbc-live-ended'));
  });

  it('displays content rating overlay at start and Jump to Live when scrubbed behind live edge', () => {
    const { el, root } = mountComponent(SbcVideoPlayer, {
      props: {
        playerState: {
          status: 'playing',
          item: { id: 'ch-1', title: 'Live Broadcast', rating: 'TV-14' },
          isLive: true,
          positionSec: 4,
          durationSec: 120,
          liveEdgeSec: 120,
          contentRating: { rating: 'TV-14', descriptors: ['Action'], visibleSec: 8 },
        },
      },
    });
    assert.equal(root.querySelector('#rating-overlay')?.style['display'], 'block');
    assert.ok(root.querySelector('#rating-overlay')?.textContent.includes('TV-14'));
    assert.equal(root.querySelector('#btn-jump-live')?.style['display'], 'inline-block');

    el.playerState = { ...el.playerState, positionSec: 120 };
    assert.equal(root.querySelector('#rating-overlay')?.style['display'], 'none');
    assert.equal(root.querySelector('#btn-jump-live')?.style['display'], 'none');
  });
});
