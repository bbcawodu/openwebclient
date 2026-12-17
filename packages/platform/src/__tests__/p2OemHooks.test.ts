import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CLIENT_CLASSES,
  PLATFORM_PROFILES,
  createDeviceContext,
  createEventBus,
  createFeatureFlags,
  createLgSystemUiBridge,
  createOemNetworkListener,
  createRemoteFeatureFlagSync,
  createTizenPreviewBridge,
  createTtsEngine,
  detectTargetPlatform,
} from '../../../../dist-lib/index.js';

describe('P2 Native OEM Adapters, OS Hooks, Remote Flags & Live TTS', () => {
  it('detects and profiles Firebolt, Vewd, FetchTV, and Claro adapters (14 total targets)', () => {
    assert.equal(Object.keys(PLATFORM_PROFILES).length, 14);
    assert.equal(detectTargetPlatform({ userAgent: 'Mozilla/5.0 Firebolt/1.0' }), 'firebolt');
    assert.equal(detectTargetPlatform({ runtimeGlobal: { __firebolt: {} } }), 'firebolt');
    assert.equal(detectTargetPlatform({ userAgent: 'Vewd Core 4.18 SmartTV' }), 'vewd');
    assert.equal(detectTargetPlatform({ userAgent: 'FetchTV STB 3.2' }), 'fetchtv');
    assert.equal(detectTargetPlatform({ userAgent: 'Claro TV Box 2.0' }), 'claro');

    const vewd = createDeviceContext({ targetId: 'vewd' });
    assert.equal(vewd.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(vewd.isAnOldDevice, true);
    assert.equal(vewd.playbackProfile.lowMemoryMode, true);

    const firebolt = createDeviceContext({ targetId: 'firebolt' });
    assert.equal(firebolt.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(firebolt.manufacturer, 'Comcast / RDK');
  });

  it('publishes Samsung Smart Hub Preview rows via DI bridge and degrades gracefully off-Tizen', async () => {
    const noop = createTizenPreviewBridge({ previewApi: null });
    assert.equal(noop.available, false);
    const noopRes = await noop.publish([{ title: 'Continue Watching', tiles: [] }]);
    assert.equal(noopRes.ok, false);
    assert.equal(noopRes.reason, 'TIZEN_PREVIEW_API_UNAVAILABLE');

    let capturedJson = '';
    const tizen = createTizenPreviewBridge({
      previewApi: {
        setPreviewData(json, onSuccess) {
          capturedJson = json;
          onSuccess?.();
        },
      },
    });
    assert.equal(tizen.available, true);
    const res = await tizen.publish([
      {
        title: 'Continue Watching',
        tiles: [
          {
            id: 'ep-9',
            title: 'Episode 9',
            imageUrl: 'https://cdn.example.com/ep9.jpg',
            deepLinkPath: '/watch/ep-9?t=320',
          },
        ],
      },
    ]);
    assert.equal(res.ok, true);
    assert.equal(res.tileCount, 1);
    const parsed = JSON.parse(capturedJson);
    assert.equal(parsed.sections[0].tiles[0].image_ratio, '16by9');
    assert.equal(JSON.parse(parsed.sections[0].tiles[0].action_data).path, '/watch/ep-9?t=320');
  });

  it('bridges Samsung webapis.network and LG Magic Remote cursor/keyboard System UI events', () => {
    const bus = createEventBus();
    const events: Array<unknown[]> = [];
    const readProp = (value: unknown, key: string): unknown =>
      value && typeof value === 'object' ? Reflect.get(value, key) : undefined;
    bus.on('network:offline', (p) => events.push(['offline', readProp(p, 'source')]));
    bus.on('network:online', (p) => events.push(['online', readProp(p, 'source')]));
    bus.on('platform:lg-system-ui', (p) =>
      events.push(['lg', readProp(p, 'pointerActive'), readProp(p, 'keyboardOpen')]),
    );

    let invokeSamsung: (state: number) => void = () => {
      assert.fail('Samsung network listener was not registered');
    };
    let removedId: number | null = null;
    const net = createOemNetworkListener({
      eventBus: bus,
      samsungNetworkApi: {
        isConnectedToGateway: () => true,
        addNetworkStateChangeListener(cb) {
          invokeSamsung = cb;
          return 77;
        },
        removeNetworkStateChangeListener(id) {
          removedId = id;
        },
      },
    });
    const stopNet = net.start();
    assert.equal(net.source, 'samsung-webapis');
    assert.equal(net.isOnline(), true);
    invokeSamsung(5); // disconnected
    assert.equal(net.isOnline(), false);
    invokeSamsung(4); // connected
    assert.equal(net.isOnline(), true);
    stopNet();
    assert.equal(removedId, 77);

    const docListeners = new Map<string, (ev: { detail?: Record<string, unknown> }) => void>();
    const lg = createLgSystemUiBridge({
      eventBus: bus,
      documentTarget: {
        addEventListener(type, fn) { docListeners.set(type, fn); },
        removeEventListener(type) { docListeners.delete(type); },
      },
    });
    const stopLg = lg.start();
    docListeners.get('cursorStateChange')?.({ detail: { visibility: true } });
    docListeners.get('keyboardStateChange')?.({ detail: { visibility: true } });
    assert.equal(lg.getState().helperArrowsVisible, true);
    assert.equal(lg.getState().keyboardOpen, true);
    stopLg();
    assert.equal(docListeners.size, 0);

    assert.deepEqual(events, [
      ['offline', 'samsung-webapis'],
      ['online', 'samsung-webapis'],
      ['lg', true, false],
      ['lg', true, true],
    ]);
  });

  it('syncs remote feature flags with TTL caching, ETag handling, and offline fallback', async () => {
    const flags = createFeatureFlags({ defaults: { betaPlayer: false, maxAds: 2 } });
    let calls = 0;
    let clock = 1000;
    const syncer = createRemoteFeatureFlagSync({
      featureFlags: flags,
      ttlMs: 30_000,
      now: () => clock,
      fetcher: async ({ etag }) => {
        calls += 1;
        if (calls === 1) return { flags: { betaPlayer: true }, etag: 'etag-1' };
        if (calls === 2) {
          assert.equal(etag, 'etag-1');
          return { flags: {}, etag: 'etag-1', notModified: true };
        }
        throw new Error('network down');
      },
    });

    const r1 = await syncer.sync();
    assert.equal(r1.source, 'remote');
    assert.equal(r1.updated, true);
    assert.equal(flags.isEnabled('betaPlayer'), true);

    // Within TTL -> served from cache without fetching
    clock += 5_000;
    const rCached = await syncer.sync();
    assert.equal(rCached.source, 'cache');
    assert.equal(calls, 1);

    // After TTL -> conditional ETag notModified
    clock += 35_000;
    const r2 = await syncer.sync();
    assert.equal(r2.source, 'cache');
    assert.equal(calls, 2);

    // Forced sync error -> graceful fallback retaining prior flags
    const r3 = await syncer.sync({ force: true });
    assert.equal(r3.source, 'fallback');
    assert.equal(flags.isEnabled('betaPlayer'), true);
  });

  it('speaks through injected OEM bridge or Web SpeechSynthesis with interrupt cancellation', () => {
    const spoken: Array<{ text: string }> = [];
    let cancelled = 0;
    const tts = createTtsEngine({
      speechSynthesis: {
        speak(u) { spoken.push(u); },
        cancel() { cancelled += 1; },
      },
      locale: 'en-US',
    });
    assert.equal(tts.backend, 'speech-synthesis');
    assert.equal(tts.speak('Play Episode 1'), true);
    assert.equal(cancelled, 1);
    assert.equal(spoken[0]?.text, 'Play Episode 1');

    tts.setEnabled(false);
    assert.equal(tts.speak('Ignored'), false);
    assert.equal(tts.getHistory().length, 1);
  });
});
