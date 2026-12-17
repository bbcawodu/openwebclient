import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  DRM_KEY_SYSTEMS,
  buildBifBuffer,
  buildShakaConfig,
  createAdBreakManager,
  createAudioQueue,
  createCastController,
  createDeviceContext,
  createDownloadManager,
  createDrmController,
  createEventBus,
  createInMemoryBackendAdapter,
  createPlaybackEngine,
  createSyncPlayController,
  createTrickplayIndex,
  createVideoElementDriver,
  detectSubtitleFormat,
  findBufferedGapJumpTarget,
  formatSubtitleStyleCss,
  formatTimecode,
  getActiveCues,
  parseBif,
  parseSubtitles,
} from '../dist-lib/index.js';

describe('Media Pipeline Integration Suite', () => {
  it('Binary BIF parser round-trips JPEG frame slices and rejects malformed headers', () => {
  const frame0 = new Uint8Array([0xff, 0xd8, 0x01, 0x02]);
  const frame1 = new Uint8Array([0xff, 0xd8, 0x03, 0x04, 0x05]);
  const frame2 = new Uint8Array([0xff, 0xd8, 0x06, 0x07]);

  const bifBytes = buildBifBuffer(
    [
      { timestampIndex: 0, data: frame0 },
      { timestampIndex: 10, data: frame1 },
      { timestampIndex: 20, data: frame2 },
    ],
    { timestampMultiplierMs: 1000 },
  );

  const parsed = parseBif(bifBytes);
  assert.equal(parsed.imageCount, 3);
  assert.equal(parsed.timestampMultiplierMs, 1000);
  const f0 = parsed.getFrameAt(0);
  const f1 = parsed.getFrameAt(14.5);
  const f2 = parsed.getFrameAt(99);
  assert.ok(f0 && f1 && f2);
  assert.deepEqual(Array.from(f0.data), Array.from(frame0));
  assert.deepEqual(Array.from(f1.data), Array.from(frame1));
  assert.deepEqual(Array.from(f2.data), Array.from(frame2));

  // Sad paths
  assert.throws(() => parseBif(new Uint8Array(10)), /too small/);
  const badMagic = new Uint8Array(bifBytes);
  badMagic[0] = 0x00;
  assert.throws(() => parseBif(badMagic), /magic header mismatch/);
});

  it('Subtitle parser handles WebVTT, SRT, and ASS/SSA, strips XSS/override tags, and matches active cues', () => {
  const vtt = `WEBVTT

00:00:01.000 --> 00:00:04.500 align:center
<b>Hello</b> <script>alert(1)</script>World

00:00:06.000 --> 00:00:09.000
Second cue`;

  assert.equal(detectSubtitleFormat(vtt), 'vtt');
  const vttCues = parseSubtitles(vtt);
  assert.equal(vttCues.length, 2);
  assert.equal(vttCues[0]?.text, 'Hello alert(1)World');
  assert.equal(getActiveCues(vttCues, 2.5)[0]?.text, 'Hello alert(1)World');
  assert.equal(getActiveCues(vttCues, 5.0).length, 0);

  const srt = `1
00:00:10,250 --> 00:00:13,750
SRT Caption Line`;
  assert.equal(detectSubtitleFormat(srt), 'srt');
  assert.equal(parseSubtitles(srt)[0]?.startSec, 10.25);

  const ass = `[Script Info]
Title: Test
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:05.00,0:00:08.50,Default,,0,0,0,,{\\pos(320,240)\\i1}Line One\\NLine Two`;
  assert.equal(detectSubtitleFormat(ass), 'ass');
  const assCues = parseSubtitles(ass);
  assert.equal(assCues.length, 1);
  assert.equal(assCues[0]?.text, 'Line One\nLine Two');

  const css = formatSubtitleStyleCss({ fontSize: 'large', backgroundOpacity: 0.5, edgeStyle: 'outline' });
  assert.equal(css.fontSize, '1.35rem');
  assert.equal(css.backgroundColor, 'rgba(0, 0, 0, 0.5)');
  assert.match(css.textShadow, /-1px -1px/);
});

  it('EME DrmController negotiates fallback key systems, acquires licenses, and flags HDCP output-restricted errors', async () => {
  const bus = createEventBus();
  const drmErrors: unknown[] = [];
  bus.on('drm:error', (e) => drmErrors.push(e));

  const sessionListeners: Record<string, (ev: { message?: ArrayBuffer }) => unknown> = {};
  let updatedLicense: unknown = null;
  const mockSession = {
    keyStatuses: new Map([['k1', 'output-restricted']]),
    addEventListener(type: string, fn: (ev: { message?: ArrayBuffer }) => unknown) {
      sessionListeners[type] = fn;
    },
    async generateRequest() {
      await sessionListeners.message?.({ message: new Uint8Array([1, 2, 3]).buffer });
      sessionListeners.keystatuseschange?.({});
    },
    async update(buf: unknown) {
      updatedLicense = buf;
    },
    async close() {},
  };

  const mockNavigator = {
    async requestMediaKeySystemAccess(sys: string) {
      if (sys === DRM_KEY_SYSTEMS.WIDEVINE) throw new Error('Widevine unavailable');
      return {
        async createMediaKeys() {
          return { createSession: () => mockSession };
        },
      };
    },
  };

  const mockVideo = {
    src: '',
    currentTime: 0,
    duration: 0,
    playbackRate: 1,
    mediaKeys: null as unknown,
    async setMediaKeys(mk: unknown) {
      this.mediaKeys = mk;
    },
    addEventListener() {},
    removeEventListener() {},
  };

  const drm = createDrmController({
    deviceContext: createDeviceContext({ targetId: 'xbox' }),
    navigatorImpl: mockNavigator,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async arrayBuffer() {
        return new Uint8Array([9, 8, 7]).buffer;
      },
    }),
    eventBus: bus,
  });

  const handle = await drm.attachToVideo(mockVideo, {
    licenseUrl: 'https://license.example.com/playready',
    initData: new Uint8Array([4, 5]),
  });
  assert.equal(handle.keySystem, DRM_KEY_SYSTEMS.PLAYREADY);
  assert.ok(updatedLicense);
  const firstDrmErr = drmErrors[0];
  assert.ok(firstDrmErr && typeof firstDrmErr === 'object' && 'code' in firstDrmErr);
  assert.equal(firstDrmErr.code, 'DRM_OUTPUT_RESTRICTED');
  await handle.dispose();
});

  it('VideoElementDriver recovers MSE buffer micro-gaps on Smart TVs and tracks QoS telemetry', async () => {
  const bus = createEventBus();
  const ranges: ReadonlyArray<readonly [number, number]> = [
    [0, 10.0],
    [10.45, 25.0],
  ];
  const buffered = {
    length: ranges.length,
    start: (i: number): number => ranges[i]?.[0] ?? 0,
    end: (i: number): number => ranges[i]?.[1] ?? 0,
  };

  assert.equal(findBufferedGapJumpTarget(buffered, 5.0, 0.8), null);
  assert.equal(findBufferedGapJumpTarget(buffered, 10.0, 0.8), 10.47);
  assert.equal(findBufferedGapJumpTarget(buffered, 10.0, 0.2), null); // Gap > tolerance

  const listeners: Record<string, (ev?: unknown) => void> = {};
  const mockVideo = {
    src: '',
    currentTime: 10.0,
    duration: 120,
    playbackRate: 1,
    buffered,
    addEventListener(type: string, fn: (ev?: unknown) => void) {
      listeners[type] = fn;
    },
    removeEventListener() {},
    async play() {},
    load() {},
    async requestPictureInPicture() {},
  };

  const driver = createVideoElementDriver({
    videoElement: mockVideo,
    deviceContext: createDeviceContext({ targetId: 'vidaa' }),
    eventBus: bus,
  });
  await driver.loadStream({ streamUrl: 'https://cdn.example.com/v.mp4', format: 'direct' });
  listeners.waiting?.(); // Should auto-jump 10.0 -> 10.47 without counting as rebuffer
  assert.equal(mockVideo.currentTime, 10.47);
  assert.equal(driver.getQos().gapJumpCount, 1);
  assert.equal(driver.getQos().rebufferCount, 0);

  // Move outside gap tolerance so waiting records a genuine rebuffer
  mockVideo.currentTime = 30;
  listeners.waiting?.();
  assert.equal(driver.getQos().rebufferCount, 1);
  listeners.playing?.();
  assert.equal(driver.setRate(1.5), 1.5);
  assert.equal(await driver.requestPictureInPicture(), true);
  driver.destroy();
});

  it('AdBreakManager fires VAST quartile beacons and enforces skip-offset countdown across multi-ad pods', () => {
  const bus = createEventBus();
  const mgr = createAdBreakManager({ eventBus: bus });

  mgr.startPod({
    id: 'pod-midroll',
    ads: [
      { id: 'ad-1', durationSec: 20, skippableAfterSec: 5 },
      { id: 'ad-2', durationSec: 10 },
    ],
  });

  // Cannot skip at t=2s
  mgr.advance(2);
  assert.equal(mgr.skipAd().skipped, false);
  assert.equal(mgr.getState().skipCountdownSec, 3);

  // Advance past 50% (t=12s) -> impression, start, firstQuartile, midpoint fired; skip allowed
  mgr.advance(10);
  const eventsSoFar = mgr.getBeacons().map((b) => b.eventType);
  assert.deepEqual(eventsSoFar, ['impression', 'start', 'firstQuartile', 'midpoint']);
  assert.equal(mgr.skipAd().skipped, true);

  // Now on ad-2; advance 10s to complete pod
  assert.equal(mgr.getState().currentAd?.id, 'ad-2');
  mgr.advance(10);
  assert.equal(mgr.getState().active, false);
});

  it('PlaybackEngine, TrickplayIndex, AudioQueue, SyncPlay, DownloadManager, and CastController operate reactively', async () => {
  const bus = createEventBus();
  const vidaaCtx = createDeviceContext({ targetId: 'vidaa' });
  const player = createPlaybackEngine({ deviceContext: vidaaCtx, eventBus: bus, maxConcurrentStreams: 2 });

  assert.equal(player.load({ id: 'e1', durationSec: 100 }, { activeStreams: 3 }).status, 'error');
  player.load(
    { id: 'e1', title: 'Ep 1', durationSec: 120, skipSegments: [{ label: 'Intro', startSec: 10, endSec: 30 }] },
    { activeStreams: 1, upNextItem: { id: 'e2', title: 'Ep 2' } },
  );
  player.seek(15);
  player.skipActiveSegment();
  assert.equal(player.getState().positionSec, 30);
  player.setPlaybackRate(1.5);
  assert.equal(player.getState().playbackRate, 1.5);
  player.setSubtitleStyle({ fontSize: 'large' });
  assert.equal(player.getState().subtitleStyle.fontSize, 'large');

  const trick = createTrickplayIndex([{ startSec: 0, endSec: 10, spriteUrl: './t0.jpg' }]);
  assert.equal(trick.getThumbnailAt(4)?.spriteUrl, './t0.jpg');

  const audio = createAudioQueue({ eventBus: bus });
  audio.enqueue({ id: 't1', title: 'T1' });
  audio.enqueue({ id: 't2', title: 'T2' });
  audio.next();
  assert.equal(audio.getState().currentTrack?.id, 't2');
  audio.toggleShuffle();
  audio.cycleRepeat();
  assert.equal(audio.getState().repeat, 'all');

  const jf = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
  const sp = createSyncPlayController({ backend: jf, eventBus: bus });
  await sp.createGroup('Room A');
  assert.equal((await sp.sendCommand('play')).state, 'playing');
  await sp.leaveGroup();

  const dl = createDownloadManager({ backend: jf, eventBus: bus });
  await dl.queueDownload({ id: 'feature-001', title: 'Feature' });
  assert.equal(dl.list().length, 1);
  dl.removeDownload('feature-001');
  assert.equal(dl.list().length, 0);

  const cast = createCastController({ backend: jf, eventBus: bus });
  const sessions = await cast.discoverSessions();
  const firstSessionId = sessions[0]?.id;
  assert.equal(typeof firstSessionId, 'string');
  cast.selectTarget(String(firstSessionId));
  const castResult = await cast.castItem('feature-001');
  assert.ok(castResult && typeof castResult === 'object' && 'ok' in castResult);
  assert.equal(castResult.ok, true);
});

  it('ShakaEngineAdapter configures ABR/buffer/gap/DRM from DeviceContext, handles DASH & HLS, and integrates into VideoElementDriver', async () => {
  const tizenProfile = createDeviceContext({ targetId: 'tizen' }).playbackProfile;
  const cfg = buildShakaConfig(tizenProfile, {
    widevineUrl: 'https://drm.example.com/wv',
    playreadyUrl: 'https://drm.example.com/pr',
  });
  assert.equal(cfg.abr.restrictions.maxBandwidth, 6_000_000);
  assert.equal(cfg.streaming.bufferBehind, 12);
  assert.equal(cfg.streaming.gapDetectionThreshold, 0.8);
  assert.equal(cfg.drm?.servers['com.widevine.alpha'], 'https://drm.example.com/wv');
  assert.equal(cfg.drm?.servers['com.microsoft.playready'], 'https://drm.example.com/pr');

  const bus = createEventBus();
  const shakaEvents: unknown[] = [];
  bus.on('player:shaka-error', (e) => shakaEvents.push(e));

  let loadedUrl: string | null = null;
  const configuredObjs: Array<{ abr?: { restrictions?: { maxBandwidth?: number } } }> = [];
  let selectedAudio: string | null = null;
  let destroyed = false;
  const listeners: Record<string, (ev?: unknown) => void> = {};

  class FakeShakaPlayer {
    static isBrowserSupported(): boolean {
      return true;
    }
    async attach() {}
    configure(c: { abr?: { restrictions?: { maxBandwidth?: number } } }) {
      configuredObjs.push(c);
    }
    addEventListener(type: string, fn: (ev?: unknown) => void) {
      listeners[type] = fn;
    }
    removeEventListener() {}
    async load(url: string) {
      loadedUrl = url;
    }
    getAudioLanguages() {
      return ['en-US', 'ja-JP'];
    }
    selectAudioLanguage(lang: string) {
      selectedAudio = lang;
    }
    getStats() {
      return { estimatedBandwidth: 5_200_000 };
    }
    async destroy() {
      destroyed = true;
    }
  }

  const fakeShaka = {
    polyfill: { installAll() {} },
    Player: FakeShakaPlayer,
  };

  const mockVideo = {
    src: '',
    currentTime: 0,
    duration: 120,
    playbackRate: 1,
    addEventListener() {},
    removeEventListener() {},
    async play() {},
    load() {},
  };

  const driver = createVideoElementDriver({
    videoElement: mockVideo,
    deviceContext: createDeviceContext({ targetId: 'tizen' }),
    eventBus: bus,
    shakaModule: fakeShaka,
  });

  const res = await driver.loadStream({
    streamUrl: 'https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd',
    format: 'dash',
  });
  assert.equal(res.activeEngine, 'shaka');
  assert.equal(loadedUrl, 'https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd');
  assert.equal(configuredObjs[0]?.abr?.restrictions?.maxBandwidth, 6_000_000);

  driver.selectAudioTrack('ja-JP');
  assert.equal(selectedAudio, 'ja-JP');

  listeners.error?.({ detail: { code: 1001, message: 'Segment fetch failed' } });
  const firstShakaEvt = shakaEvents[0];
  assert.ok(firstShakaEvt && typeof firstShakaEvt === 'object' && 'code' in firstShakaEvt);
  assert.equal(firstShakaEvt.code, 1001);

  assert.equal(formatTimecode(0), '00:00');
  assert.equal(formatTimecode(75), '01:15');
  assert.equal(formatTimecode(3661), '1:01:01');

  await driver.destroy();
  assert.equal(destroyed, true);
});

});
