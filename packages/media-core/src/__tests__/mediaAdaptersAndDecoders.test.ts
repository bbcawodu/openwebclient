import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DrmKeySessionLike } from '@openwebclient/media-shaka/drm/index';
import type { TizenAvPlayApiLike, TizenAvPlayListener } from '@openwebclient/media-shaka/driver/index';
import {
  buildShakaConfig,
  createAudioQueue,
  createDrmController,
  createEpisodeSelectors,
  createEventBus,
  createImaSdkAdapter,
  createOmidViewabilityAdapter,
  createPalNonceAdapter,
  createQoeBeaconTransport,
  createShakaEngineAdapter,
  createTizenAvPlayDriver,
  createTruexAdAdapter,
  createWatchHistoryPlugin,
  parseVastTimecodeSec,
  parseVastXml,
  parseVmapXml,
  probeBrowserDeviceProfile,
  resolveTrickplaySpritePosition,
} from '../../../../dist-lib/index.js';

describe('VAST & VMAP Ad Parsers', () => {
  describe('parseVastTimecodeSec & parseVastXml', () => {
    it('should parse HH:MM:SS and percentage timecodes and return null for invalid strings', () => {
      assert.equal(parseVastTimecodeSec('00:01:30'), 90);
      assert.equal(parseVastTimecodeSec('25%', 60), 15);
      assert.equal(parseVastTimecodeSec('50%', 0), null);
      assert.equal(parseVastTimecodeSec('invalid'), null);
      assert.equal(parseVastTimecodeSec(null), null);
    });

    it('should parse linear ads, skipoffset percentages, media file dimensions, tracking beacons, and ignore non-linear blocks', () => {
      const xml = `
        <VAST version="4.2">
          <Ad id="ad-nonlinear"><InLine><AdTitle>Banner</AdTitle><Creatives><Creative><NonLinearAds/></Creative></Creatives></InLine></Ad>
          <Ad id="ad-1">
            <InLine>
              <AdTitle><![CDATA[Launch Spot]]></AdTitle>
              <Impression><![CDATA[https://imp.example/1]]></Impression>
              <Creatives><Creative>
                <Linear skipoffset="25%">
                  <Duration>00:00:20</Duration>
                  <TrackingEvents>
                    <Tracking event="start">https://trk.example/start</Tracking>
                    <Tracking event="complete">https://trk.example/complete</Tracking>
                  </TrackingEvents>
                  <VideoClicks><ClickThrough><![CDATA[https://click.example/go]]></ClickThrough></VideoClicks>
                  <MediaFiles>
                    <MediaFile type="video/mp4" bitrate="2500" width="1280" height="720"><![CDATA[https://cdn.example/ad.mp4]]></MediaFile>
                    <MediaFile type="video/mp4"></MediaFile>
                  </MediaFiles>
                </Linear>
              </Creative></Creatives>
            </InLine>
          </Ad>
        </VAST>
      `;

      const parsed = parseVastXml(xml);
      assert.equal(parsed.version, '4.2');
      assert.equal(parsed.ads.length, 1);
      assert.equal(parsed.ads[0]?.title, 'Launch Spot');
      assert.equal(parsed.ads[0]?.durationSec, 20);
      assert.equal(parsed.ads[0]?.skippableAfterSec, 5);
      assert.equal(parsed.ads[0]?.clickThroughUrl, 'https://click.example/go');
      assert.equal(parsed.ads[0]?.mediaFiles.length, 1);
      assert.equal(parsed.ads[0]?.mediaFiles[0]?.bitrate, 2500);
      assert.equal(parsed.ads[0]?.mediaFiles[0]?.width, 1280);
      assert.equal(parsed.ads[0]?.mediaFiles[0]?.height, 720);
      assert.deepEqual(parsed.ads[0]?.trackingEvents['start'], ['https://trk.example/start']);

      const pod = parsed.toAdPod('pod-main');
      assert.equal(pod.id, 'pod-main');
      assert.equal(pod.ads[0]?.skippableAfterSec, 5);
    });
  });

  describe('parseVmapXml', () => {
    it('should parse and order pre-roll, mid-roll, and post-roll breaks across timeOffset formats', () => {
      const vmap = `
        <vmap:VMAP version="1.0">
          <vmap:AdBreak breakId="post" breakType="linear" timeOffset="end">
            <vmap:AdSource><vmap:AdTagURI><![CDATA[https://ads.example/post]]></vmap:AdTagURI></vmap:AdSource>
          </vmap:AdBreak>
          <vmap:AdBreak breakId="mid-pct" breakType="linear" timeOffset="50%">
            <vmap:AdSource><vmap:AdTagURI>https://ads.example/mid50</vmap:AdTagURI></vmap:AdSource>
          </vmap:AdBreak>
          <vmap:AdBreak breakId="mid-tc" breakType="linear" timeOffset="00:05:00">
            <vmap:AdSource><vmap:VASTAdData><VAST version="4.0"><Ad id="inline-1"><InLine><Creatives><Creative><Linear><Duration>00:00:15</Duration></Linear></Creative></Creatives></InLine></Ad></VAST></vmap:VASTAdData></vmap:AdSource>
          </vmap:AdBreak>
          <vmap:AdBreak breakId="pre" breakType="linear" timeOffset="start">
            <vmap:AdSource><vmap:AdTagURI>https://ads.example/pre</vmap:AdTagURI></vmap:AdSource>
          </vmap:AdBreak>
          <vmap:AdBreak breakId="pct-0" breakType="linear" timeOffset="0%"><vmap:AdSource/></vmap:AdBreak>
          <vmap:AdBreak breakId="pct-100" breakType="linear" timeOffset="100%"><vmap:AdSource/></vmap:AdBreak>
        </vmap:VMAP>
      `;

      const schedule = parseVmapXml(vmap);
      assert.equal(schedule.version, '1.0');
      assert.equal(schedule.breaks[0]?.position, 'pre-roll');
      assert.equal(schedule.breaks.find((b) => b.breakId === 'mid-tc')?.offsetSec, 300);
      assert.equal(schedule.breaks.find((b) => b.breakId === 'mid-tc')?.inlineVast?.ads[0]?.id, 'inline-1');
      assert.equal(schedule.breaks.find((b) => b.breakId === 'mid-pct')?.position, 'mid-roll');
      assert.equal(schedule.breaks.find((b) => b.breakId === 'pct-100')?.position, 'post-roll');
      assert.equal(schedule.breaks[schedule.breaks.length - 1]?.position, 'post-roll');
    });
  });
});

describe('PAL Nonce, IMA, OMID, and TrueX Ad SDK Adapters', () => {
  describe('createPalNonceAdapter', () => {
    it('should delegate lifecycle signals to injected PAL SDK and fall back cleanly when SDK is absent', async () => {
      const bus = createEventBus();
      const emitted: unknown[] = [];
      bus.on('ads:pal-nonce', (d) => emitted.push(d));

      const signals: unknown[][] = [];
      const mockSdk = {
        ConsentSettings: class { [key: string]: unknown; },
        NonceRequest: class { [key: string]: unknown; },
        NonceLoader: class {
          async loadNonceManager(req: Record<string, unknown>) {
            signals.push(['load', req['descriptionUrl'], req['videoWidth']]);
            return {
              getNonce: () => 'pal-sdk-nonce-123',
              sendPlaybackStart: () => { signals.push(['start']); },
              sendPlaybackEnd: () => { signals.push(['end']); },
              sendAdClick: () => { signals.push(['click']); },
              sendTouch: (e: unknown) => { signals.push(['touch', e]); },
            };
          }
        },
      };

      const sdkAdapter = createPalNonceAdapter({ palSdk: mockSdk, eventBus: bus });
      const res = await sdkAdapter.generateNonce({
        descriptionUrl: 'https://openclient.example/watch/1',
        adWillAutoPlay: true,
        videoWidth: 1920,
        videoHeight: 1080,
      });
      assert.deepEqual(res, { nonce: 'pal-sdk-nonce-123', sdkBacked: true });
      assert.equal(sdkAdapter.getLastNonce(), 'pal-sdk-nonce-123');

      sdkAdapter.sendPlaybackStart();
      sdkAdapter.sendAdClick();
      sdkAdapter.sendTouch({ x: 10 });
      sdkAdapter.sendPlaybackEnd();
      assert.equal(signals.length, 5);

      const fallbackAdapter = createPalNonceAdapter({ palSdk: null, eventBus: bus });
      const fb = await fallbackAdapter.generateNonce({ descriptionUrl: 'https://openclient.example' });
      assert.equal(fb.sdkBacked, false);
      assert.ok(fb.nonce.startsWith('pal-fallback-'));
      assert.equal(emitted.length, 2);
    });
  });

  describe('createImaSdkAdapter, createOmidViewabilityAdapter, and createTruexAdAdapter', () => {
    it('should handle SDK-backed and fallback paths for IMA, OMID, and TrueX', async () => {
      const imaCalls: unknown[] = [];
      const ima = createImaSdkAdapter({
        adsLoader: {
          requestAds: (req) => { imaCalls.push(req); },
          destroy: () => { imaCalls.push('destroyed'); },
        },
      });
      assert.equal(ima.mode, 'google-ima');
      assert.equal(ima.requestAdTag('   ').requested, false);
      assert.deepEqual(ima.requestAdTag('https://ads.example/tag', { width: 1920, height: 1080 }), {
        requested: true,
        mode: 'google-ima',
      });
      ima.destroy();
      assert.equal(imaCalls.length, 2);

      const imaFallback = createImaSdkAdapter();
      assert.equal(imaFallback.mode, 'clean-room-fallback');
      assert.equal(imaFallback.requestAdTag('https://ads.example/tag').mode, 'clean-room-fallback');
      assert.equal(imaFallback.requestAdTag('').requested, false);
      imaFallback.destroy();

      const omidLog: unknown[][] = [];
      const omid = createOmidViewabilityAdapter({
        client: {
          startSession: (c) => { omidLog.push(['start', c.partnerName]); },
          recordImpression: () => { omidLog.push(['imp']); },
          recordQuartile: (q) => { omidLog.push(['q', q]); },
          finishSession: () => { omidLog.push(['finish']); },
        },
      });
      omid.impression();
      omid.quartile('start');
      omid.finish();
      assert.equal(omid.getEvents().length, 0);

      omid.start('https://watch.example/1');
      assert.equal(omid.active, true);
      omid.impression();
      omid.quartile('midpoint');
      omid.finish();
      assert.equal(omid.active, false);
      assert.deepEqual(omid.getEvents(), ['session:start', 'impression', 'quartile:midpoint', 'session:finish']);

      const truexEmpty = createTruexAdAdapter();
      assert.equal(truexEmpty.available, false);
      assert.deepEqual(await truexEmpty.offerInteractiveOptIn('https://truex.example'), {
        optedIn: false,
        skipLinearPod: false,
      });

      const truex = createTruexAdAdapter({
        client: {
          async requestInteractiveAd() {
            return { optedIn: true, earnedCredit: true };
          },
        },
      });
      assert.equal(truex.available, true);
      assert.deepEqual(await truex.offerInteractiveOptIn('https://truex.example/cfg', 'u-1'), {
        optedIn: true,
        skipLinearPod: true,
      });
    });
  });
});

describe('createTizenAvPlayDriver', () => {
  describe('native Tizen AVPlay lifecycle and listener events', () => {
    it('should reject load when AVPlay API is unavailable on the host', async () => {
      const driver = createTizenAvPlayDriver({ avplay: null });
      assert.equal(driver.available, false);
      await assert.rejects(() => driver.load('https://cdn.example/s.m3u8'), /not available/i);
      driver.stop();
      driver.destroy();
    });

    it('should configure DRM, emit EventBus callbacks, handle reload, and tear down cleanly', async () => {
      const bus = createEventBus();
      const events: Array<[string, unknown?]> = [];
      bus.on('avplay:buffering', (d) =>
        events.push(['buf', d && typeof d === 'object' ? Reflect.get(d, 'buffering') : undefined]),
      );
      bus.on('avplay:buffering-progress', (d) =>
        events.push(['prog', d && typeof d === 'object' ? Reflect.get(d, 'percent') : undefined]),
      );
      bus.on('avplay:timeupdate', (d) =>
        events.push(['time', d && typeof d === 'object' ? Reflect.get(d, 'currentTimeSec') : undefined]),
      );
      bus.on('avplay:ended', () => events.push(['ended']));
      bus.on('avplay:error', (d) =>
        events.push(['err', d && typeof d === 'object' ? Reflect.get(d, 'code') : undefined]),
      );

      let listener: TizenAvPlayListener | null = null;
      const getListener = (): TizenAvPlayListener | null => listener;
      const calls: unknown[][] = [];
      const mockAvPlay: TizenAvPlayApiLike = {
        open: (u: string) => { calls.push(['open', u]); },
        setDisplayRect: (...args: number[]) => { calls.push(['rect', ...args]); },
        setDrm: (t: string, op: string, p: string) => { calls.push(['drm', t, op, JSON.parse(p)]); },
        setListener: (l: TizenAvPlayListener) => { listener = l; },
        prepareAsync: (ok: () => void) => { ok(); },
        play: () => { calls.push(['play']); },
        pause: () => { calls.push(['pause']); },
        seekTo: (ms: number) => { calls.push(['seek', ms]); },
        stop: () => { calls.push(['stop']); },
        close: () => { calls.push(['close']); },
      };

      const driver = createTizenAvPlayDriver({ avplay: mockAvPlay, eventBus: bus });
      assert.equal(driver.available, true);
      await driver.load('https://cdn.example/video.mpd', {
        type: 'PLAYREADY',
        licenseServer: 'https://drm.example/pr',
        customData: 'tok=1',
      });

      const activeListener = getListener();
      assert.ok(activeListener);
      activeListener.onbufferingstart?.();
      activeListener.onbufferingprogress?.(50);
      activeListener.onbufferingcomplete?.();
      activeListener.oncurrentplaytime?.(12500);
      activeListener.onstreamcompleted?.();
      activeListener.onerror?.('PLAYER_ERROR_CONNECTION_FAILED');

      assert.equal(driver.getCurrentTimeSec(), 12.5);
      driver.play();
      driver.pause();
      driver.seekToSec(30);
      assert.equal(driver.getCurrentTimeSec(), 30);

      await driver.load('https://cdn.example/video2.mpd');
      driver.stop();
      driver.destroy();

      assert.ok(
        calls.some(
          (c) =>
            c[0] === 'drm' &&
            c[1] === 'PLAYREADY' &&
            Boolean(c[3] && typeof c[3] === 'object' && Reflect.get(c[3], 'CustomData') === 'tok=1'),
        ),
      );
      assert.ok(events.some((e) => e[0] === 'prog' && e[1] === 50));
      assert.ok(events.some((e) => e[0] === 'err' && e[1] === 'PLAYER_ERROR_CONNECTION_FAILED'));
    });
  });
});

describe('Shaka Config & Engine Adapter', () => {
  describe('buildShakaConfig', () => {
    it('should tune buffering for low-memory devices and merge Widevine, PlayReady, FairPlay, and custom DRM servers', () => {
      const lowMem = buildShakaConfig(
        { maxBitrateKbps: 6000, bufferGoalSec: 10, lowMemoryMode: true, gapJumpToleranceSec: 1 },
        {
          widevineUrl: 'https://drm.example/wv',
          playreadyUrl: 'https://drm.example/pr',
          fairplayUrl: 'https://drm.example/fp',
          servers: { 'org.w3.clearkey': 'https://drm.example/ck' },
        },
      );
      assert.equal(lowMem.abr.restrictions.maxBandwidth, 6_000_000);
      assert.equal(lowMem.streaming.rebufferingGoal, 2);
      assert.equal(lowMem.streaming.bufferBehind, 12);
      assert.equal(lowMem.streaming.retryParameters.maxAttempts, 4);
      assert.equal(Object.keys(lowMem.drm?.servers ?? {}).length, 4);
    });
  });

  describe('createShakaEngineAdapter', () => {
    it('should validate required options and browser support, handle legacy constructor, emit events, and toggle text tracks', async () => {
      const stubVideo = () => ({ src: '', currentTime: 0, duration: 0, playbackRate: 1 });
      await assert.rejects(() => createShakaEngineAdapter({}), /requires a videoElement/);
      await assert.rejects(() => createShakaEngineAdapter({ videoElement: stubVideo() }), /requires a streamUrl/);

      const unsupportedMod = {
        Player: class {
          attach?: (video: unknown) => Promise<void>;
          constructor(_video?: unknown) {}
          static isBrowserSupported() { return false; }
          async load() {}
        },
      };
      await assert.rejects(
        () => createShakaEngineAdapter({ videoElement: stubVideo(), streamUrl: 'https://cdn/m.mpd', shakaModule: unsupportedMod }),
        /not supported/i,
      );

      const bus = createEventBus();
      const events: Array<[string, unknown]> = [];
      bus.on('playback:error', (d) =>
        events.push(['err', d && typeof d === 'object' ? Reflect.get(d, 'code') : undefined]),
      );
      bus.on('playback:bitrate-changed', (d) =>
        events.push(['abr', d && typeof d === 'object' ? Reflect.get(d, 'height') : undefined]),
      );

      const listeners = new Map<string, (ev?: unknown) => void>();
      const selected: Array<[string, unknown?]> = [];
      class LegacyShakaPlayer {
        attach?: (video: unknown) => Promise<void>;
        constructor(_video?: unknown) {}
        static isBrowserSupported() { return true; }
        configure() {}
        async load() {}
        addEventListener(type: string, fn: (ev: unknown) => void) { listeners.set(type, fn); }
        removeEventListener(type: string) { listeners.delete(type); }
        getVariantTracks() { return [{ active: true, height: 1080, bandwidth: 5_000_000, videoCodec: 'avc1' }]; }
        getAudioLanguages() { return ['en', 'ja']; }
        selectAudioLanguage(l: string) { selected.push(['audio', l]); }
        getTextTracks() { return [{ language: 'en' }]; }
        setTextTrackVisibility(v: boolean) { selected.push(['vis', v]); }
        selectTextLanguage(l: string) { selected.push(['text', l]); }
        getStats() { return { estimatedBandwidth: 5_000_000 }; }
        async destroy() { selected.push(['destroy']); }
      }

      const adapter = await createShakaEngineAdapter({
        videoElement: stubVideo(),
        streamUrl: 'https://cdn.example/m.mpd',
        shakaModule: { Player: LegacyShakaPlayer, polyfill: { installAll() {} } },
        eventBus: bus,
      });

      assert.deepEqual(adapter.getAudioLanguages?.(), ['en', 'ja']);
      assert.equal(adapter.getTextTracks?.().length, 1);
      const stats = adapter.getStats?.();
      assert.equal(stats && typeof stats === 'object' ? Reflect.get(stats, 'estimatedBandwidth') : undefined, 5_000_000);
      adapter.selectAudioLanguage?.('ja');
      adapter.selectTextTrack?.('en');
      adapter.selectTextTrack?.('off');

      listeners.get('error')?.({ detail: { code: 6001, message: 'DRM timeout' } });
      listeners.get('adaptation')?.();

      await adapter.destroy?.();
      assert.deepEqual(events, [['err', 6001], ['abr', 1080]]);
      assert.ok(selected.some((s) => s[0] === 'vis' && s[1] === false));
      assert.ok(selected.some((s) => s[0] === 'destroy'));
    });
  });
});

describe('DRM Controller, Episode Selectors & QoE Beacon Transport', () => {
  describe('createDrmController error and keystatus flows', () => {
    it('should report EME unavailability and surface HDCP output-restricted, expired, and HTTP license errors', async () => {
      const noEme = createDrmController({ navigatorImpl: null });
      const res = await noEme.probeSupportedKeySystem();
      assert.equal(res.supported, false);

      const stubVideo = () => ({ src: '', currentTime: 0, duration: 0, playbackRate: 1 });
      await assert.rejects(() => noEme.attachToVideo(stubVideo()), /setMediaKeys/);
      await assert.rejects(
        () => noEme.attachToVideo({ ...stubVideo(), setMediaKeys: async () => {} }),
        /EME API unavailable/,
      );

      const bus = createEventBus();
      const drmEvents: Array<[string, unknown]> = [];
      bus.on('drm:error', (d) =>
        drmEvents.push(['err', d && typeof d === 'object' ? Reflect.get(d, 'code') : undefined]),
      );
      bus.on('drm:key-status', (d) =>
        drmEvents.push(['status', d && typeof d === 'object' ? Reflect.get(d, 'statuses') : undefined]),
      );

      const sessionListeners = new Map<string, (ev: { message?: ArrayBuffer }) => unknown>();
      let currentStatuses = ['usable'];
      const mockSession: DrmKeySessionLike = {
        keyStatuses: { forEach: (cb: (status: string) => void) => currentStatuses.forEach(cb) },
        addEventListener: (t: string, fn: (ev: { message?: ArrayBuffer }) => void) => { sessionListeners.set(t, fn); },
        generateRequest: async () => {},
        update: async () => {},
        close: async () => {},
      };
      const videoListeners = new Map<string, (ev: unknown) => void>();
      const video = {
        ...stubVideo(),
        setMediaKeys: async () => {},
        addEventListener: (t: string, fn: (ev: unknown) => void) => { videoListeners.set(t, fn); },
        removeEventListener: (t: string) => { videoListeners.delete(t); },
      };

      const drm = createDrmController({
        eventBus: bus,
        navigatorImpl: {
          requestMediaKeySystemAccess: async () => ({
            createMediaKeys: async () => ({ createSession: () => mockSession }),
          }),
        },
        fetchImpl: async () => ({ ok: false, status: 403, arrayBuffer: async () => new ArrayBuffer(0) }),
      });

      const handle = await drm.attachToVideo(video, {
        licenseUrl: 'https://drm.example/lic',
        initData: new Uint8Array([1, 2, 3]),
      });
      assert.equal(drm.getActiveKeySystem(), 'com.widevine.alpha');

      await sessionListeners.get('message')?.({ message: new ArrayBuffer(4) });
      sessionListeners.get('keystatuseschange')?.({});
      currentStatuses = ['output-restricted'];
      sessionListeners.get('keystatuseschange')?.({});
      currentStatuses = ['expired'];
      sessionListeners.get('keystatuseschange')?.({});

      videoListeners.get('encrypted')?.({ initDataType: 'cenc', initData: new Uint8Array([9]) });
      await handle.dispose();

      assert.ok(drmEvents.some((e) => e[0] === 'err' && e[1] === 'DRM_LICENSE_HTTP_403'));
      assert.ok(drmEvents.some((e) => e[0] === 'err' && e[1] === 'DRM_OUTPUT_RESTRICTED'));
      assert.ok(drmEvents.some((e) => e[0] === 'err' && e[1] === 'DRM_LICENSE_EXPIRED'));
      assert.ok(drmEvents.some((e) => e[0] === 'status' && Array.isArray(e[1]) && e[1][0] === 'usable'));
    });
  });

  describe('createEpisodeSelectors', () => {
    it('should resolve localized titles, duration fallbacks, synopsis, rating, and thumbnail fallbacks', () => {
      const sel = createEpisodeSelectors('currentEpisode');
      const state = {
        locale: 'ja-JP',
        catalog: {
          currentEpisode: {
            id: 'ep-5',
            title: { 'en-us': 'Starlight', 'ja-jp': 'Hoshizora' },
            duration: 1440,
            synopsis: 'Episode five',
            rating: 'TV-14',
            posterUrl: '/poster.jpg',
          },
        },
      };
      const ep = sel.currentEpisode?.(state);
      assert.equal(ep && typeof ep === 'object' ? Reflect.get(ep, 'id') : undefined, 'ep-5');
      assert.equal(sel.currentEpisodeTitle?.(state), 'Hoshizora');
      assert.equal(sel.currentEpisodeDuration?.(state), 1440);
      assert.equal(sel.currentEpisodeSynopsis?.(state), 'Episode five');
      assert.equal(sel.currentEpisodeRating?.(state), 'TV-14');
      assert.equal(sel.currentEpisodeThumbnail?.(state), '/poster.jpg');
      assert.equal(sel.currentEpisodeTitle?.({}), '');
      assert.equal(sel.currentEpisodeDuration?.({ catalog: { currentEpisode: { duration: Number.NaN } } }), null);
    });
  });

  describe('createQoeBeaconTransport', () => {
    it('should retry failed HTTP batches, record exhausted failures, and flush via sendBeacon on unload', async () => {
      assert.throws(() => createQoeBeaconTransport({ endpointUrl: '' }), /endpointUrl is required/);

      let attempt = 0;
      const sentBeacons: Array<{ url: string; body: unknown }> = [];
      const transport = createQoeBeaconTransport({
        endpointUrl: 'https://qoe.example/beacons',
        batchSize: 10,
        flushIntervalMs: 0,
        maxRetries: 1,
        baseDelayMs: 1,
        sleepImpl: async () => {},
        fetchImpl: async () => {
          attempt += 1;
          if (attempt <= 2) return { ok: false, status: 500 };
          return { ok: true, status: 200 };
        },
        sendBeaconImpl: (url, body) => {
          sentBeacons.push({ url, body });
          return true;
        },
      });

      assert.deepEqual(await transport.flush(), { sent: 0, failed: 0 });

      transport.enqueue('playback:start', { itemId: 'ep-1' });
      assert.equal(transport.getPendingCount(), 1);
      const failed = await transport.flush();
      assert.deepEqual(failed, { sent: 0, failed: 1 });
      assert.equal(transport.getStats().failedCount, 1);

      transport.enqueue('playback:recovered', { itemId: 'ep-1' });
      const ok = await transport.flush();
      assert.deepEqual(ok, { sent: 1, failed: 0 });

      transport.enqueue('playback:stop', { itemId: 'ep-1' });
      const beaconRes = await transport.flush({ useBeacon: true });
      assert.deepEqual(beaconRes, { sent: 1, failed: 0 });
      assert.equal(sentBeacons.length, 1);
      transport.destroy?.();
    });
  });

  describe('createAudioQueue, createWatchHistoryPlugin, trickplay & deviceProfileProber', () => {
    it('should handle empty queue guards, shuffle, repeat-all, repeat-one, prev, togglePlay, and clear', () => {
      const bus = createEventBus();
      const q = createAudioQueue({ eventBus: bus });
      assert.equal(q.togglePlay().playing, false);
      assert.equal(q.next().currentIndex, -1);
      assert.equal(q.prev().currentIndex, -1);

      q.enqueue({ id: 't1', title: 'Track 1' });
      q.enqueue({ id: 't2', title: 'Track 2' });
      q.togglePlay();
      assert.equal(q.getState().playing, false);
      q.togglePlay();
      assert.equal(q.getState().playing, true);

      q.next();
      assert.equal(q.getState().currentIndex, 1);
      q.next();
      assert.equal(q.getState().playing, false);

      q.cycleRepeat(); // all
      q.next();
      assert.equal(q.getState().currentIndex, 0);
      q.cycleRepeat(); // one
      q.next();
      assert.equal(q.getState().currentIndex, 0);
      q.cycleRepeat(); // off

      q.toggleShuffle();
      q.next();
      q.prev();
      q.clear();
      assert.equal(q.getState().tracks.length, 0);
    });

    it('should validate watch history payloads, deduplicate checkpoints, catch report errors, and flush on unload', async () => {
      assert.throws(() => Reflect.apply(createWatchHistoryPlugin, undefined, [{}]), /reportProgress function/);

      const reported: Array<{ checkpointSec?: number }> = [];
      let failOnce = true;
      const winHandlers = new Map<string, () => void>();
      const fakeWin = {
        addEventListener: (t: string, fn: () => void) => { winHandlers.set(t, fn); },
        removeEventListener: (t: string) => { winHandlers.delete(t); },
      };
      const bus = createEventBus();
      const plugin: ReturnType<typeof createWatchHistoryPlugin> = Reflect.apply(createWatchHistoryPlugin, undefined, [
        {
          intervalMs: 0,
          windowRef: fakeWin,
          reportProgress: async (p: { checkpointSec?: number }) => {
            if (failOnce) {
              failOnce = false;
              throw new Error('API 503');
            }
            reported.push(p);
            return { ok: true };
          },
        },
      ]);
      plugin.install({ eventBus: bus, store: null });

      assert.equal(await plugin.submitProgress(null), null);
      assert.equal(await plugin.submitProgress({ checkpoint: 10 }), null);
      assert.equal(await plugin.submitProgress({ videoId: 'v1', checkpoint: Number.NaN }), null);
      assert.equal(await plugin.submitProgress({ videoId: 'v1', checkpoint: 0 }), null);

      const warnLogs: string[] = [];
      const errorLogs: string[] = [];
      const origWarn = console.warn;
      const origError = console.error;
      console.warn = (...args) => warnLogs.push(args.join(' '));
      console.error = (...args) => errorLogs.push(args.join(' '));
      try {
        assert.equal(await plugin.submitProgress({ videoId: 'v1', checkpoint: 15.9 }), null);
        assert.equal(await plugin.submitProgress({ videoId: 'v1', checkpoint: 15.2 }), null);
        assert.ok(await plugin.submitProgress({ videoId: 'v1', checkpoint: 30.5 }));
      } finally {
        console.warn = origWarn;
        console.error = origError;
      }
      assert.equal(errorLogs.length, 0);
      assert.ok(warnLogs.some((msg) => msg.includes('Unable to persist playback progress')));
      assert.equal(reported[0]?.checkpointSec, 30);

      bus.emit('playback:timeupdate', { itemId: 'v1', positionSec: 45, durationSec: 100 });
      winHandlers.get('beforeunload')?.();
      winHandlers.get('pagehide')?.();
      bus.emit('playback:ended', { itemId: 'v1', durationSec: 100 });
      plugin.destroy?.();
    });

    it('should compute trickplay sprite coordinates and probe browser media capabilities safely', async () => {
      const tile = resolveTrickplaySpritePosition({
        serverUrl: 'https://jf.local/',
        itemId: 'ep-1',
        positionSec: 65,
        apiKey: 'secret-key',
        info: {
          width: 320,
          height: 180,
          tileWidth: 5,
          tileHeight: 5,
          thumbnailCount: 100,
          intervalMs: 10000,
        },
      });
      assert.equal(tile?.offsetX, -320);
      assert.equal(tile?.offsetY, -180);
      assert.ok(tile?.tileUrl.includes('api_key=secret-key'));

      const invalid = resolveTrickplaySpritePosition({
        serverUrl: 'https://jf.local',
        itemId: 'ep-1',
        positionSec: -5,
        info: { width: 320, height: 180, tileWidth: 0, tileHeight: 0, thumbnailCount: 0, intervalMs: 0 },
      });
      assert.equal(invalid, null);

      const profile = await probeBrowserDeviceProfile({
        canPlayType: (mime) => (mime.includes('avc1') || mime.includes('mp4a') ? 'probably' : ''),
        supportsLibassWasm: false,
      });
      assert.ok(Array.isArray(profile.DirectPlayProfiles));
      assert.equal(profile.SubtitleProfiles.find((s) => s.Format === 'ass')?.Method, 'Encode');

      const fallbackProfile = await probeBrowserDeviceProfile({
        mediaCapabilities: {
          async decodingInfo() { throw new Error('probe error'); },
        },
      });
      assert.deepEqual(fallbackProfile.SupportedCodecs.video, ['h264']);
      assert.deepEqual(fallbackProfile.SupportedCodecs.audio, ['aac']);
    });
  });
});
