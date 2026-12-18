import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus, createPersistedStorage } from '@openwebclient/core';
import {
  INPUT_ACTIONS,
  createAppLifecycleGuard,
  createInputManager,
  createScreenWakeLockController,
  createSpatialDomNavigator,
  registerTizenMediaKeys,
} from '@openwebclient/platform';
import { createQoeBeaconTransport } from '@openwebclient/media-core';
import {
  buildShakaConfig,
  createDrmController,
  createFairPlayController,
  createShakaEngineAdapter,
  createTizenAvPlayDriver,
  createVideoElementDriver,
  detectClockSkewMs,
} from '@openwebclient/media-shaka';
import { bindVideoEvents } from '../packages/ui-player/src/bindVideoEvents.ts';

describe('Clean-Room Device-Lab Hardening Invariants (RFC-003 §2.8)', () => {
  describe('Safe Web Storage Boot Guard (Safari Private / Locked TV WebViews)', () => {
    it('should fall back to in-memory storage when accessing global localStorage throws SecurityError', () => {
      const prevDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        get() {
          throw new Error('SecurityError: The operation is insecure.');
        },
      });

      try {
        const storage = createPersistedStorage({ namespace: 'tv-boot-test' });
        assert.equal(storage.set('theme', 'dark'), true);
        assert.equal(storage.get('theme', 'light'), 'dark');
      } finally {
        if (prevDescriptor) Object.defineProperty(globalThis, 'localStorage', prevDescriptor);
        else delete (globalThis as Record<string, unknown>)['localStorage'];
      }
    });
  });

  describe('Tizen Hardware Media Key Registration & IME-Safe Input Guards', () => {
    it('should register Tizen playback keys via registerKeyBatch and fall back to per-key registerKey', () => {
      const batched: string[] = [];
      const unregistered: string[] = [];
      const reg = registerTizenMediaKeys({
        tvInputDevice: {
          registerKeyBatch: (keys) => batched.push(...keys),
          unregisterKeyBatch: (keys) => unregistered.push(...keys),
        },
      });
      assert.equal(reg.usedBatchApi, true);
      assert.ok(batched.includes('MediaStop'));
      reg.unregister();
      assert.deepEqual(unregistered, batched);

      const legacyKeys: string[] = [];
      const legacy = registerTizenMediaKeys({
        tvInputDevice: {
          registerKey: (k) => legacyKeys.push(k),
          unregisterKey: () => {},
        },
      });
      assert.equal(legacy.usedBatchApi, false);
      assert.equal(legacyKeys.length, 6);
      legacy.unregister();
    });

    it('should map Tizen/webOS Stop (413) & Exit (10182) and avoid hijacking IME or text-input keys', () => {
      const input = createInputManager();
      assert.equal(input.handleKeyEvent({ keyCode: 413 })?.action, INPUT_ACTIONS.STOP);
      assert.equal(input.handleKeyEvent({ keyCode: 10182 })?.action, INPUT_ACTIONS.EXIT);

      // CJK IME composition Enter must never trigger SELECT
      assert.equal(input.handleKeyEvent({ key: 'Enter', isComposing: true }), null);

      // Editing inside INPUT / TEXTAREA / contentEditable must not hijack Arrows or Enter
      assert.equal(input.handleKeyEvent({ key: 'ArrowLeft', target: { tagName: 'INPUT' } }), null);
      assert.equal(input.handleKeyEvent({ key: 'Enter', target: { tagName: 'TEXTAREA' } }), null);
      assert.equal(input.handleKeyEvent({ key: 'ArrowRight', target: { isContentEditable: true } }), null);

      // Explicit Escape / TV hardware Back still exits input cleanly
      assert.equal(input.handleKeyEvent({ key: 'Escape', target: { tagName: 'INPUT' } })?.action, INPUT_ACTIONS.BACK);
      assert.equal(input.handleKeyEvent({ keyCode: 10009, target: { tagName: 'INPUT' } })?.action, INPUT_ACTIONS.BACK);
    });
  });

  describe('App Visibility Suspend/Resume Guard & Spatial Focus Recovery', () => {
    it('should deduplicate suspend/resume transitions on visibilitychange, pagehide, and window focus', () => {
      const bus = createEventBus();
      const events: string[] = [];
      bus.on('platform:suspend', () => events.push('suspend'));
      bus.on('platform:resume', () => events.push('resume'));

      const docListeners = new Map<string, () => void>();
      const winListeners = new Map<string, () => void>();
      const doc = {
        hidden: false,
        visibilityState: 'visible',
        addEventListener: (t: string, fn: () => void) => { docListeners.set(t, fn); },
        removeEventListener: (t: string) => { docListeners.delete(t); },
      };
      const win = {
        addEventListener: (t: string, fn: () => void) => { winListeners.set(t, fn); },
        removeEventListener: (t: string) => { winListeners.delete(t); },
      };

      const guard = createAppLifecycleGuard({ eventBus: bus, documentTarget: doc, windowTarget: win });
      guard.start();

      doc.hidden = true;
      doc.visibilityState = 'hidden';
      docListeners.get('visibilitychange')?.();
      winListeners.get('pagehide')?.(); // deduped
      assert.equal(guard.isSuspended(), true);

      doc.hidden = false;
      doc.visibilityState = 'visible';
      winListeners.get('focus')?.();
      assert.equal(guard.isSuspended(), false);
      assert.deepEqual(events, ['suspend', 'resume']);

      guard.stop();
      assert.equal(docListeners.size, 0);
      assert.equal(winListeners.size, 0);
    });

    it('should survive legacy scrollIntoView errors and recover focus onto a live element after OS overlays', () => {
      let focusedCount = 0;
      let fallbackScrollCalled = false;
      const el1 = {
        isConnected: true,
        matches: () => true,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 50 }),
        focus: () => { focusedCount += 1; },
        scrollIntoView: (opts?: unknown) => {
          if (typeof opts === 'object') throw new Error('Options unsupported on Chromium 53');
          fallbackScrollCalled = true;
        },
      };
      const el2 = {
        isConnected: true,
        matches: () => true,
        getBoundingClientRect: () => ({ left: 120, top: 0, width: 100, height: 50 }),
        focus: () => {},
        scrollIntoView: () => {},
      };
      const nav = createSpatialDomNavigator({
        rootContainer: { querySelectorAll: () => [el1, el2] },
      });

      nav.focusElement(el1);
      assert.equal(fallbackScrollCalled, true);

      // Simulate TV OS overlay stealing focus while el1 is still connected
      const recovered = nav.recoverFocus();
      assert.equal(recovered, el1);
      assert.equal(focusedCount, 2);

      // Simulate el1 detached during rerender -> falls back to first live candidate
      el1.isConnected = false;
      const navAfterDetach = createSpatialDomNavigator({
        rootContainer: { querySelectorAll: () => [el2] },
      });
      assert.equal(navAfterDetach.recoverFocus(), el2);
    });
  });

  describe('Autoplay Rejection, Bounded Gap-Jump Loop Guard, Stall Watchdog & Bounded DRM Teardown', () => {
    it('should surface autoplay NotAllowedError, retry muted when enabled, cap gap-jump loops, and fire stall watchdog', async () => {
      const bus = createEventBus();
      const emitted: string[] = [];
      bus.on('video:autoplay-blocked', () => emitted.push('blocked'));
      bus.on('video:autoplay-muted-fallback', () => emitted.push('muted-fallback'));
      bus.on('video:stall-timeout', () => emitted.push('stall-timeout'));

      const listeners = new Map<string, (ev: unknown) => void>();
      let playCalls = 0;
      const mockVideo = {
        src: '',
        muted: false,
        currentTime: 0,
        duration: 120,
        playbackRate: 1,
        buffered: { length: 1, start: () => 0.4, end: () => 10 },
        addEventListener: (t: string, fn: (ev: unknown) => void) => { listeners.set(t, fn); },
        removeEventListener: (t: string) => { listeners.delete(t); },
        play: async () => {
          playCalls += 1;
          if (playCalls === 1) {
            const err = new Error('Autoplay blocked');
            err.name = 'NotAllowedError';
            throw err;
          }
        },
        pause: () => {},
      };

      const driver = createVideoElementDriver({
        videoElement: mockVideo,
        eventBus: bus,
        useShakaByDefault: false,
        fallbackMutedAutoplay: true,
        maxGapJumpsPerWindow: 2,
        stallTimeoutMs: 20,
      });

      const res = await driver.loadStream({ streamUrl: 'https://cdn.example.com/v.mp4', format: 'direct' });
      assert.equal(res.autoplay.started, true);
      assert.equal(res.autoplay.mutedFallback, true);
      assert.equal(mockVideo.muted, true);

      // Cap consecutive gap jumps at 2 so hardware decoders never loop infinitely
      mockVideo.currentTime = 0;
      assert.notEqual(driver.checkAndRecoverGap(), null);
      mockVideo.currentTime = 0;
      assert.notEqual(driver.checkAndRecoverGap(), null);
      mockVideo.currentTime = 0;
      assert.equal(driver.checkAndRecoverGap(), null);

      // Trigger stalled -> watchdog emits video:stall-timeout
      listeners.get('stalled')?.({});
      await new Promise((r) => setTimeout(r, 40));
      assert.deepEqual(emitted, ['blocked', 'muted-fallback', 'stall-timeout']);

      driver.destroy();
    });

    it('should prevent hung EME session.close() from deadlocking dispose() and detach setMediaKeys(null)', async () => {
      let detachedWithNull = false;
      const hungSession = {
        generateRequest: async () => {},
        update: async () => {},
        close: () => new Promise<void>(() => {}), // Never resolves (hung TV TEE)
      };
      const drm = createDrmController({
        closeTimeoutMs: 25,
        navigatorImpl: {
          requestMediaKeySystemAccess: async () => ({
            createMediaKeys: async () => ({ createSession: () => hungSession }),
          }),
        },
      });
      const handle = await drm.attachToVideo(
        {
          src: '',
          currentTime: 0,
          duration: 120,
          playbackRate: 1,
          setMediaKeys: async (keys: unknown) => {
            if (keys === null) detachedWithNull = true;
          },
        },
        { initData: new Uint8Array([1, 2, 3]) },
      );

      const t0 = Date.now();
      await handle.dispose();
      assert.ok(Date.now() - t0 < 500, 'dispose() must not hang forever on wedged CDM session');
      assert.equal(detachedWithNull, true);
    });

    it('should guard Tizen AVPlay suspend/restore and reset handle cleanly when prepareAsync rejects', async () => {
      const calls: string[] = [];
      let failPrepare = true;
      const driver = createTizenAvPlayDriver({
        avplay: {
          open: (u) => calls.push(`open:${u}`),
          setListener: () => {},
          prepareAsync: (ok, err) => (failPrepare ? err('DECODE_FAIL') : ok()),
          play: () => calls.push('play'),
          pause: () => calls.push('pause'),
          seekTo: () => {},
          suspend: () => calls.push('suspend'),
          restore: () => calls.push('restore'),
          stop: () => {
            calls.push('stop');
            throw new Error('INVALID_STATE');
          },
          close: () => calls.push('close'),
        },
      });

      await assert.rejects(() => driver.load('https://cdn.example.com/bad.m3u8'));
      assert.ok(calls.includes('close'));

      failPrepare = false;
      await driver.load('https://cdn.example.com/good.m3u8');
      driver.suspend();
      driver.restore();
      driver.destroy(); // must swallow stop() INVALID_STATE cleanly
      assert.ok(calls.includes('suspend'));
      assert.ok(calls.includes('restore'));
    });

    it('should enforce one-shot intro auto-skip and update buffering state on waiting/stalled in bindVideoEvents', () => {
      const listeners = new Map<string, () => void>();
      const fakeVideo = Object.assign(new EventTarget(), {
        currentTime: 15,
        duration: 120,
        addEventListener: (t: string, fn: () => void) => { listeners.set(t, fn); },
        removeEventListener: (t: string) => { listeners.delete(t); },
      });

      const host = Object.assign(new EventTarget(), {
        _els: null,
        _driver: null,
        _state: {
          status: 'playing',
          positionSec: 0,
          durationSec: 120,
          isLive: false,
          item: { id: 'ep-1' },
          activeSkipSegment: null as { label: string; startSec: number; endSec: number } | null,
        },
        _cues: [],
        _skipSegments: [{ label: 'Skip Intro', startSec: 10, endSec: 90 }],
        _autoSkipIntros: true,
        _bif: null,
        _bifPreview: {} as never,
        _qos: null,
        _errorMessage: '',
        ensureDom() {},
        updateTimeline() {},
        updateCaption() {},
        updateStatusAndButtons() {},
        updateBanners() {},
        updateQos() {},
        updateView() {},
      });

      const unbind = bindVideoEvents({ host: host as never, video: fakeVideo as never });

      // First entry into intro auto-skips to 90s
      listeners.get('timeupdate')?.();
      assert.equal(fakeVideo.currentTime, 90);

      // User manually rewinds back into intro (20s) -> MUST NOT loop-skip again!
      fakeVideo.currentTime = 20;
      listeners.get('timeupdate')?.();
      assert.equal(fakeVideo.currentTime, 20);
      assert.equal(host._state.activeSkipSegment?.label, 'Skip Intro');

      // Hardware stall updates buffering status and playing clears it
      listeners.get('stalled')?.();
      assert.equal(host._state.status, 'buffering');
      listeners.get('playing')?.();
      assert.equal(host._state.status, 'playing');

      unbind();
      assert.equal(listeners.size, 0);
    });
  });

  describe('Round 2 Elite-Tier Hardening (FairPlay Rotation, Clock Skew, TextTrack Cue Cleanup, QoE Cap, Shaka Quota & Wake Lock)', () => {
    it('should expire FairPlay certs by TTL and auto-refresh on 401/403/412 CKC rotation errors', async () => {
      let nowMs = 1_000_000;
      let certFetches = 0;
      let ckcCalls = 0;
      const fp = createFairPlayController({
        certificateUrl: 'https://drm.example.com/cert',
        licenseUrl: 'https://drm.example.com/ckc',
        certTtlMs: 1000,
        now: () => nowMs,
        fetchImpl: async (url) => {
          if (url.endsWith('/cert')) {
            certFetches += 1;
            return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array([certFetches]).buffer };
          }
          ckcCalls += 1;
          if (ckcCalls === 1) return { ok: false, status: 412, arrayBuffer: async () => new ArrayBuffer(0) };
          return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array([9, 9]).buffer };
        },
      });

      assert.equal((await fp.fetchAppCertificate())[0], 1);
      assert.equal((await fp.fetchAppCertificate())[0], 1); // cached within TTL
      nowMs += 2000;
      assert.equal((await fp.fetchAppCertificate())[0], 2); // refreshed after TTL expiry

      const ckc = await fp.exchangeSpcForCkc(new Uint8Array([1]), 'cid-1');
      assert.equal(ckc.length, 2);
      assert.equal(certFetches, 3); // auto-refreshed on 412 before retry
      fp.clearCertificateCache();
    });

    it('should detect Smart TV cold-boot RTC clock skew from HTTP Date headers', () => {
      const localNow = Date.parse('2026-12-17T12:00:00Z');
      const ok = detectClockSkewMs('Thu, 17 Dec 2026 12:00:10 GMT', localNow);
      assert.equal(ok.skewed, false);

      const coldBootSkew = detectClockSkewMs('Thu, 17 Dec 2026 12:00:00 GMT', Date.parse('1970-01-01T00:00:00Z'));
      assert.equal(coldBootSkew.skewed, true);
      assert.ok(coldBootSkew.skewMs > 0);
    });

    it('should cap QoE beacon queue with a ring buffer so offline TV sessions never OOM', () => {
      const qoe = createQoeBeaconTransport({
        endpointUrl: 'https://qoe.example.com/v1/beacons',
        batchSize: 100,
        maxQueueSize: 3,
        flushIntervalMs: 0,
      });

      for (let i = 0; i < 5; i += 1) qoe.enqueue('playback:stall', { i });
      const stats = qoe.getStats();
      assert.equal(stats.pendingCount, 3);
      assert.equal(stats.droppedCount, 2);
      qoe.destroy?.();
    });

    it('should strip TextTrack cues during video teardown and emit Shaka QuotaExceededError recovery signals', async () => {
      const removedCues: unknown[] = [];
      const mockTrack = {
        mode: 'showing',
        cues: [{ id: 'c1' }, { id: 'c2' }],
        removeCue: (c: unknown) => { removedCues.push(c); },
      };
      const driver = createVideoElementDriver({
        videoElement: {
          src: 'https://cdn.example.com/a.mp4',
          currentTime: 0,
          duration: 60,
          playbackRate: 1,
          textTracks: [mockTrack],
        } as never,
        useShakaByDefault: false,
      });
      driver.destroy();
      assert.equal(mockTrack.mode, 'disabled');
      assert.equal(removedCues.length, 2);

      const cfg = buildShakaConfig({ lowMemoryMode: true });
      assert.equal(cfg.streaming.safeSeekOffset, 5);
      assert.equal(cfg.manifest?.retryParameters.maxAttempts, 4);

      const bus = createEventBus();
      const alerts: string[] = [];
      bus.on('playback:quota-exceeded', () => alerts.push('quota'));
      bus.on('playback:decode-error', () => alerts.push('decode'));

      const shakaCallbacks: { onErr?: (ev: unknown) => void } = {};
      const adapter = await createShakaEngineAdapter({
        videoElement: { src: '', currentTime: 0, duration: 0, playbackRate: 1 },
        streamUrl: 'https://cdn.example.com/master.m3u8',
        eventBus: bus,
        shakaModule: {
          Player: class {
            addEventListener(type: string, fn: (ev: unknown) => void) {
              if (type === 'error') shakaCallbacks.onErr = fn;
            }
            async load() {}
            async destroy() {}
          } as never,
        },
      });
      shakaCallbacks.onErr?.({ detail: { code: 3016, message: 'QuotaExceededError' } });
      shakaCallbacks.onErr?.({ detail: { code: 3015, message: 'MEDIA_ERR_DECODE' } });
      assert.deepEqual(alerts, ['quota', 'decode']);
      await adapter.destroy?.();
    });

    it('should acquire, re-acquire on visibilitychange, and release Screen Wake Lock across W3C & Tizen hosts', async () => {
      let requests = 0;
      let releases = 0;
      const wakeCallbacks: { onRelease?: () => void } = {};
      const docListeners = new Map<string, () => void>();
      const doc = {
        hidden: false,
        visibilityState: 'visible',
        addEventListener: (t: string, fn: () => void) => { docListeners.set(t, fn); },
        removeEventListener: (t: string) => { docListeners.delete(t); },
      };

      const wake = createScreenWakeLockController({
        documentTarget: doc,
        wakeLockApi: {
          request: async () => {
            requests += 1;
            return {
              addEventListener: (t, fn) => { if (t === 'release') wakeCallbacks.onRelease = fn; },
              release: async () => { releases += 1; },
            };
          },
        },
      });

      assert.equal(await wake.acquire(), true);
      assert.equal(wake.isActive(), true);
      wakeCallbacks.onRelease?.(); // OS releases lock on hide
      assert.equal(wake.isActive(), false);
      docListeners.get('visibilitychange')?.(); // tab returns visible -> re-acquires
      await new Promise((r) => setTimeout(r, 10));
      assert.equal(requests, 2);

      await wake.destroy();
      assert.equal(releases, 1);
      assert.equal(docListeners.size, 0);
    });
  });
});
