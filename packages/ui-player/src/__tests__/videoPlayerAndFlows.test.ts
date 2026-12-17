import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  SbcAccountMigration,
  SbcBadge,
  SbcButton,
  SbcCatalogFilterBar,
  SbcComplianceGate,
  SbcConfirmDialog,
  SbcContentRatingBug,
  SbcDevToolsOverlay,
  SbcEmptyState,
  SbcEndSlate,
  SbcLiveBadge,
  SbcOnboardingSplash,
  SbcPaginationBar,
  SbcPaywallPlans,
  SbcProfileCustomization,
  SbcProgressBar,
  SbcQosHud,
  SbcQrCode,
  SbcResponsiveImage,
  SbcServerAdminConsole,
  SbcSkipButton,
  SbcSpinner,
  SbcSubtitlePreviewer,
  SbcTrailerPreview,
  SbcVideoPlayer,
  buildSrcSet,
  createEventBus,
  registerAllComponents,
} from '../../../../dist-lib/index.js';
import { MockElement, mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

function asMockElement(node: unknown): MockElement {
  assert.ok(node instanceof MockElement);
  return node;
}

function buildMinimalBif(frameCount = 2): Uint8Array {
  const headerSize = 64;
  const indexSize = (frameCount + 1) * 8;
  const frameBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const total = headerSize + indexSize + frameCount * frameBytes.length;
  const buf = new ArrayBuffer(total);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);
  bytes.set([0x89, 0x42, 0x49, 0x46, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  view.setUint32(8, 0, true);
  view.setUint32(12, frameCount, true);
  view.setUint32(16, 1000, true);
  let dataOffset = headerSize + indexSize;
  for (let i = 0; i < frameCount; i += 1) {
    view.setUint32(headerSize + i * 8, i * 10, true);
    view.setUint32(headerSize + i * 8 + 4, dataOffset, true);
    bytes.set(frameBytes, dataOffset);
    dataOffset += frameBytes.length;
  }
  view.setUint32(headerSize + frameCount * 8, 0xffffffff, true);
  view.setUint32(headerSize + frameCount * 8 + 4, dataOffset, true);
  return bytes;
}

describe('SbcVideoPlayer controls, video events, and media loading', () => {
  describe('loadMediaController integration', () => {
    it('should load a stream with WebVTT subtitles and BIF trickplay frames and sync Shaka audio languages', async () => {
      const { el } = mountComponent(SbcVideoPlayer);
      Reflect.set(el, '_driver', {
        async loadStream() {
          return {
            engine: 'shaka',
            adapter: { getAudioLanguages: () => ['en-US', 'ja-JP'] },
          };
        },
        getQos: () => ({ bitrateKbps: 5400, droppedFrames: 0, bufferHealthSec: 12 }),
        setRate() {},
        selectAudioTrack() {},
        selectTextTrack() {},
        requestPictureInPicture: async () => {},
        destroy() {},
      });

      const res = await el.loadMedia({
        streamUrl: 'https://cdn.example.com/master.mpd',
        format: 'dash',
        subtitlesText: 'WEBVTT\n\n00:00:01.000 --> 00:00:05.000\nHello world',
        bifBuffer: buildMinimalBif(2),
      });
      assert.ok(res);
      assert.equal(Reflect.get(res, 'engine'), 'shaka');
      assert.deepEqual(el._state.audioTracks, ['en-US', 'ja-JP']);
      assert.equal(el._cues.length, 1);
      assert.ok(el._bif);

      const missing = await el.loadMedia({ streamUrl: '' });
      assert.equal(missing, null);
    });

    it('should quarantine invalid BIF buffers and surface stream loader errors in the error banner', async () => {
      const { el } = mountComponent(SbcVideoPlayer);
      Reflect.set(el, '_driver', {
        async loadStream() {
          throw new Error('Manifest 404');
        },
        getQos: () => null,
        setRate() {},
        selectAudioTrack() {},
        selectTextTrack() {},
        requestPictureInPicture: async () => {},
        destroy() {},
      });

      const res = await el.loadMedia({
        streamUrl: 'https://cdn.example.com/missing.mpd',
        bifBuffer: new Uint8Array([1, 2, 3]),
      });
      assert.equal(res, null);
      assert.equal(el._bif, null);
      assert.equal(el._errorMessage, 'Manifest 404');
    });

    it('should never render third-party iframes, require streamGatewayUrl for YouTube/RTSP, and play natively via gateway or blob URL', async () => {
      const { el, root } = mountComponent(SbcVideoPlayer);
      assert.equal(root.querySelector('iframe'), null);

      const ytBlocked = await el.loadNetworkUrl('https://youtu.be/dQw4w9WgXcQ?t=30', { autoplay: true });
      assert.equal(ytBlocked, null);
      assert.ok(el._errorMessage.includes('iframe embeds are disabled'));

      const blocked = await el.loadNetworkUrl('rtsp://cam.local:554/front');
      assert.equal(blocked, null);
      assert.ok(el._errorMessage.includes('streamGatewayUrl'));

      const loadedHistory: Array<Record<string, unknown>> = [];
      Reflect.set(el, '_driver', {
        async loadStream(args: Record<string, unknown>) {
          loadedHistory.push(args);
          return { activeEngine: 'shaka', streamUrl: String(args.streamUrl ?? ''), adapter: null };
        },
        getQos: () => null,
        setRate() {},
        selectAudioTrack() {},
        selectTextTrack() {},
        requestPictureInPicture: async () => false,
        destroy() {},
      });

      const ytProxied = await el.loadNetworkUrl('https://youtu.be/dQw4w9WgXcQ', {
        streamGatewayUrl: 'http://localhost:8097/stream?url={url}',
      });
      assert.equal(ytProxied?.activeEngine, 'shaka');
      const ytArgs = loadedHistory.at(-1);
      assert.ok(typeof ytArgs?.streamUrl === 'string' && ytArgs.streamUrl.startsWith('http://localhost:8097/stream?url=https%3A%2F%2Fwww.youtube.com'));

      const proxied = await el.loadNetworkUrl('rtsp://cam.local:554/front', {
        streamGatewayUrl: 'https://gw.local/hls',
      });
      assert.equal(proxied?.activeEngine, 'shaka');
      const rtspArgs = loadedHistory.at(-1);
      assert.equal(rtspArgs?.format, 'hls');
      assert.ok(typeof rtspArgs?.streamUrl === 'string' && rtspArgs.streamUrl.startsWith('https://gw.local/hls?source=rtsp'));

      const localRes = await el.loadNetworkUrl('blob:https://openclient.local/my-video');
      assert.equal(localRes?.activeEngine, 'shaka');
      const localArgs = loadedHistory.at(-1);
      assert.equal(localArgs?.format, 'direct');
    });
  });

  describe('bindControlEvents user interactions', () => {
    it('should handle transport buttons, scrubber trickplay preview, volume, tracks, PiP, fullscreen, and keyboard shortcuts', () => {
      const { el, dispatched } = mountComponent(SbcVideoPlayer);
      const els = el._els;
      assert.ok(els);
      const calls: Array<[string, ...unknown[]]> = [];
      Reflect.set(el, '_driver', {
        setRate: (r: number) => calls.push(['rate', r]),
        selectAudioTrack: (a: string) => calls.push(['audio', a]),
        selectTextTrack: (s: string) => calls.push(['sub', s]),
        requestPictureInPicture: async () => { calls.push(['pip']); return true; },
        getQos: () => ({ bitrateKbps: 3200 }),
        destroy() {},
      });
      Reflect.set(el, '_bif', {
        getFrameAt: () => ({ index: 1, timestampSec: 10, length: 4, bytes: new Uint8Array([0xff, 0xd8]) }),
      });
      el._state = { ...el._state, durationSec: 200, liveEdgeSec: 195, isLive: true };
      const video = asMockElement(els.video);
      const stage = asMockElement(els.stage);
      const scrubber = asMockElement(els.scrubber);
      const scrubPreview = asMockElement(els.scrubPreview);
      const btnMute = asMockElement(els.btnMute);
      const volSlider = asMockElement(els.volSlider);
      const selRate = asMockElement(els.selRate);
      const selAudio = asMockElement(els.selAudio);
      const selSub = asMockElement(els.selSub);
      const btnPip = asMockElement(els.btnPip);
      const btnFs = asMockElement(els.btnFs);

      Reflect.set(video, 'src', 'https://cdn.example.com/v.mp4');
      video.currentTime = 25;
      Reflect.set(stage, 'requestFullscreen', async () => { calls.push(['fs']); });

      const btnPlay = stage.querySelector('button[data-cmd="toggle-play"]');
      const btnBack = stage.querySelector('button[data-cmd="seek-back"]');
      const btnFwd = stage.querySelector('button[data-cmd="seek-forward"]');
      const btnLive = stage.querySelector('button[data-cmd="jump-live"]');

      btnPlay?.click();
      assert.equal(video.paused, false);
      btnPlay?.click();
      assert.equal(video.paused, true);

      btnBack?.click();
      assert.equal(video.currentTime, 15);
      btnFwd?.click();
      assert.equal(video.currentTime, 25);
      btnLive?.click();
      assert.equal(video.currentTime, 195);

      scrubber.value = '40';
      scrubber.dispatchEvent({ type: 'input' });
      assert.equal(video.currentTime, 40);
      assert.equal(scrubPreview.style.display, 'block');
      scrubber.dispatchEvent({ type: 'change' });
      assert.equal(scrubPreview.style.display, 'none');

      el._state = { ...el._state, status: 'ad-break' };
      scrubber.value = '100';
      scrubber.dispatchEvent({ type: 'input' });
      assert.equal(video.currentTime, 40);

      btnMute.click();
      assert.equal(Reflect.get(video, 'muted'), true);
      assert.equal(btnMute.textContent, 'Unmute');
      volSlider.value = '0.6';
      volSlider.dispatchEvent({ type: 'input' });
      assert.equal(Reflect.get(video, 'muted'), false);
      assert.equal(btnMute.textContent, 'Mute');

      selRate.value = '1.5';
      selRate.dispatchEvent({ type: 'change' });
      selAudio.value = 'ja-JP';
      selAudio.dispatchEvent({ type: 'change' });
      selSub.value = 'en-US';
      selSub.dispatchEvent({ type: 'change' });
      btnPip.click();
      btnFs.click();

      stage.dispatchEvent({ type: 'keydown', key: 'k' });
      stage.dispatchEvent({ type: 'keydown', key: 'm' });
      stage.dispatchEvent({ type: 'keydown', key: 'f' });

      assert.ok(calls.some(([c, v]) => c === 'rate' && v === 1.5));
      assert.ok(calls.some(([c, v]) => c === 'audio' && v === 'ja-JP'));
      assert.ok(calls.some(([c, v]) => c === 'sub' && v === 'en-US'));
      assert.ok(calls.some(([c]) => c === 'pip'));
      assert.ok(calls.some(([c]) => c === 'fs'));
      assert.ok(dispatched.some((e) => e.type === 'sbc-player-action' && e.detail.command === 'seek'));
    });
  });

  describe('bindVideoEvents DOM media lifecycle', () => {
    it('should update state and emit player events on loadedmetadata, timeupdate, play, pause, ended, live-ended, and error', () => {
      const { el, dispatched } = mountComponent(SbcVideoPlayer);
      assert.ok(el._els);
      const video = asMockElement(el._els.video);
      el._state = { ...el._state, isLive: true, item: { id: 'ch-1', title: 'Live News' } };

      video.duration = 360;
      video.dispatchEvent({ type: 'loadedmetadata' });
      assert.equal(el._state.durationSec, 360);

      video.currentTime = 45;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(el._state.positionSec, 45);
      assert.ok(dispatched.some((e) => e.type === 'sbc-player-timeupdate' && e.detail.positionSec === 45));

      video.dispatchEvent({ type: 'play' });
      assert.equal(el._state.status, 'playing');

      video.dispatchEvent({ type: 'pause' });
      assert.equal(el._state.status, 'paused');

      el._state = { ...el._state, status: 'ad-break' };
      video.dispatchEvent({ type: 'pause' });
      assert.equal(el._state.status, 'ad-break');

      video.dispatchEvent({ type: 'ended' });
      assert.equal(el._state.status, 'ended');
      assert.ok(dispatched.some((e) => e.type === 'sbc-live-ended' && e.detail.itemId === 'ch-1'));
      assert.ok(dispatched.some((e) => e.type === 'sbc-player-ended' && e.detail.isLive === true));

      Reflect.set(video, 'error', { code: 3, message: 'Decode pipeline stalled' });
      video.dispatchEvent({ type: 'error' });
      assert.equal(el._errorMessage, 'Decode pipeline stalled');

      Reflect.set(video, 'error', { code: 4 });
      video.dispatchEvent({ type: 'error' });
      assert.ok(el._errorMessage.includes('code 4'));
    });

    it('should discover live Shaka text tracks, anchor live-edge DVR sidecar cues, and surface no-CC broadcast status', async () => {
      const { el } = mountComponent(SbcVideoPlayer);
      assert.ok(el._els);
      const video = asMockElement(el._els.video);
      const selected: string[] = [];
      let shakaTextTracks: Array<{ language?: string; originalTextId?: string }> = [];
      const eventBus = createEventBus();

      Reflect.set(el, '_driver', {
        async loadStream() {
          return {
            activeEngine: 'shaka',
            streamUrl: 'https://live.example.com/master.m3u8',
            adapter: {
              getAudioLanguages: () => ['ja', 'en-us'],
              getTextTracks: () => shakaTextTracks,
            },
          };
        },
        getQos: () => ({ startupTimeMs: 120, rebufferCount: 0, rebufferDurationMs: 0, gapJumpCount: 0, activeEngine: 'shaka' }),
        getActiveAdapter: () => null,
        setRate: () => 1,
        selectAudioTrack() {},
        selectTextTrack: (lang: string) => selected.push(lang),
        requestPictureInPicture: async () => false,
        destroy() {},
      });

      // 1) Live broadcast with DVR epoch offset + sidecar WebVTT cues
      el.playerState = { isLive: true, subtitleTrack: 'en-US', item: { id: 'live-1', title: 'Live Broadcast' } };
      await el.loadMedia({
        streamUrl: 'https://live.example.com/master.m3u8',
        format: 'hls',
        eventBus,
        subtitlesText: 'WEBVTT\n\n00:00:01.000 --> 00:00:06.000\nLive relative caption cue',
      });
      video.currentTime = 42150;
      video.dispatchEvent({ type: 'timeupdate' });
      video.currentTime = 42152;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(el._els.caption.textContent, 'Live relative caption cue');
      assert.equal(el._els.caption.style.display, 'block');

      // 2) Live broadcast with no embedded tracks & no sidecar cues shows honest CC status
      await el.loadMedia({
        streamUrl: 'https://live.example.com/no-cc.m3u8',
        format: 'hls',
        eventBus,
      });
      assert.ok(el._els.caption.textContent?.includes('no embedded caption track'));
      assert.equal(el._els.caption.style.display, 'block');

      // 3) Late-arriving live CEA-608 tracks on trackschanged update CC menu & auto-select active track
      shakaTextTracks = [{ language: 'und', originalTextId: 'CC1' }, { language: 'en' }];
      eventBus.emit('player:tracks-changed', {});
      assert.ok(el._state.subtitleTracks.includes('CC1'));
      assert.ok(el._state.subtitleTracks.includes('en'));
      assert.ok(selected.includes('en-US'));
      assert.equal(el._els.caption.style.display, 'none');

      // 4) Switching CC back to off clears overlay and notifies driver
      el.playerState = { subtitleTrack: 'off' };
      assert.equal(selected.at(-1), 'off');
      assert.equal(el._els.caption.style.display, 'none');
    });
  });
});

describe('SbcProfileCustomization', () => {
  describe('customize, welcome, and downgrade modes', () => {
    it('should update avatar/backdrop selections, emit save, and handle two-step delete confirmation and cancellation', () => {
      const { root, dispatched } = mountComponent(SbcProfileCustomization, {
        props: {
          config: { mode: 'customize', profileId: 'p-1', profileName: '<b>Alex</b>', avatarId: 'avatar-orbit' },
        },
      });
      assert.ok(root.innerHTML.includes('&lt;b&gt;Alex&lt;/b&gt;'));

      root.querySelector('#avatar-picker')?.dispatchEvent({ type: 'sbc-avatar-select', detail: { avatarId: 'avatar-nova' } });
      root.querySelector('#backdrop-picker')?.dispatchEvent({ type: 'sbc-backdrop-select', detail: { backdropId: 'bg-aurora' } });
      root.querySelector('button[data-action="save"]')?.click();

      const saved = dispatched.find((e) => e.detail.action === 'save');
      assert.equal(saved?.detail.avatarId, 'avatar-nova');
      assert.equal(saved?.detail.backdropId, 'bg-aurora');

      root.querySelector('button[data-action="request-delete"]')?.click();
      const confirmCancel = root.querySelector('#delete-confirm');
      assert.ok(confirmCancel);
      confirmCancel.dispatchEvent({ type: 'sbc-cancel' });
      assert.equal(root.querySelector('#delete-confirm'), null);

      root.querySelector('button[data-action="request-delete"]')?.click();
      root.querySelector('#delete-confirm')?.dispatchEvent({ type: 'sbc-confirm' });
      assert.ok(dispatched.some((e) => e.detail.action === 'delete' && e.detail.profileId === 'p-1'));
    });

    it('should render welcome and downgrade modes and emit welcome-complete and downgrade-prune events', () => {
      const { el, root, dispatched } = mountComponent(SbcProfileCustomization, {
        props: { config: { mode: 'welcome', profileId: 'p-2', profileName: 'Sam' } },
      });
      root.querySelector('button[data-action="continue-welcome"]')?.click();
      assert.ok(dispatched.some((e) => e.detail.action === 'welcome-complete'));

      el.config = {
        mode: 'downgrade',
        maxAllowedProfiles: 1,
        profiles: [
          { id: 'p-primary', name: 'Owner', isPrimary: true },
          { id: 'p-extra', name: 'Guest' },
        ],
      };
      root.querySelector('button[data-prune="p-extra"]')?.click();
      assert.ok(dispatched.some((e) => e.detail.action === 'downgrade-prune' && e.detail.profileId === 'p-extra'));
    });
  });
});

describe('SbcComplianceGate & SbcOnboardingSplash', () => {
  describe('compliance gate modes', () => {
    it('should emit mode-specific primary and secondary actions for tos, force-update, and session-expired', () => {
      const { el, root, dispatched } = mountComponent(SbcComplianceGate, {
        props: { config: { kind: 'tos', tosVersion: '2026-04' } },
      });
      assert.ok(root.innerHTML.includes('2026-04'));
      root.querySelector('button[data-action="primary"]')?.click();
      root.querySelector('button[data-action="secondary"]')?.click();

      el.config = { kind: 'force-update', version: '1.0.0', minVersion: '2.0.0', updateUrl: 'https://store.example' };
      assert.ok(root.innerHTML.includes('2.0.0'));
      root.querySelector('button[data-action="primary"]')?.click();
      root.querySelector('button[data-action="secondary"]')?.click();

      el.config = { kind: 'session-expired' };
      root.querySelector('button[data-action="primary"]')?.click();

      const actions = dispatched.map((e) => e.detail.action);
      assert.deepEqual(actions, ['accept-tos', 'sign-out', 'open-update', 'exit-app', 'reauthenticate']);
    });
  });

  describe('onboarding walkthrough and splash screen', () => {
    it('should render splash mode via attributes and advance through onboarding steps to completion or skip', () => {
      const { el, root, dispatched } = mountComponent(SbcOnboardingSplash, {
        attrs: { mode: 'splash', 'app-name': 'OpenClient TV', status: 'Connecting...' },
      });
      assert.ok(root.innerHTML.includes('OpenClient TV'));
      assert.ok(SbcOnboardingSplash.observedAttributes.includes('mode'));

      el.setAttribute('mode', 'onboarding');
      el.steps = [
        { id: 's1', title: 'Step One', description: 'First' },
        { id: 's2', title: 'Step Two', description: 'Second' },
      ];
      root.querySelector('button[data-action="next"]')?.click();
      assert.ok(root.innerHTML.includes('Step Two'));
      root.querySelector('button[data-action="complete"]')?.click();
      root.querySelector('button[data-action="skip"]')?.click();

      assert.deepEqual(dispatched.map((e) => e.detail.action), ['complete', 'skip']);
    });
  });
});

describe('SbcDevToolsOverlay & SbcResponsiveImage', () => {
  describe('developer diagnostics drawer', () => {
    it('should toggle drawer open state, render QoS and events, and emit feature flag toggle events', () => {
      const { el, root, dispatched } = mountComponent(SbcDevToolsOverlay, {
        props: {
          snapshot: {
            targetId: 'tizen',
            backendId: 'jellyfin',
            basePath: '/previews/pr-1/',
            flags: { lowMemoryMode: true },
            qos: { bitrateKbps: 4200 },
            recentEvents: [{ eventName: 'playback:play' }],
          },
        },
      });
      assert.equal(el.open, false);
      root.querySelector('button[data-action="toggle"]')?.click();
      assert.equal(el.open, true);
      assert.ok(root.innerHTML.includes('playback:play'));

      root.querySelector('button[data-flag="lowMemoryMode"]')?.click();
      const toggleEvt = dispatched.find((e) => e.type === 'sbc-devtools-toggle');
      const flagEvt = dispatched.find((e) => e.type === 'sbc-devtools-flag-toggle');
      assert.deepEqual(toggleEvt?.detail, { open: true });
      assert.deepEqual(flagEvt?.detail, { key: 'lowMemoryMode', value: false });
      el.open = false;
      assert.equal(el.open, false);
    });
  });

  describe('responsive picture/srcset and IntersectionObserver hydration', () => {
    it('should build srcset with proper query separators and reveal picture markup when intersecting', () => {
      assert.equal(buildSrcSet('https://img.example/a.jpg', [320, 640], 'avif'), 'https://img.example/a.jpg?w=320&fm=avif 320w, https://img.example/a.jpg?w=640&fm=avif 640w');
      assert.equal(buildSrcSet('https://img.example/a.jpg?v=2', [320]), 'https://img.example/a.jpg?v=2&w=320 320w');
      assert.ok(SbcResponsiveImage.observedAttributes.includes('src'));

      const origIO = globalThis.IntersectionObserver;
      const observerCallbacks: Array<(entries: Array<{ isIntersecting: boolean }>) => void> = [];
      let disconnected = 0;
      class StubIntersectionObserver {
        constructor(cb: (entries: Array<{ isIntersecting: boolean }>) => void) {
          observerCallbacks.push(cb);
        }
        observe(): void {}
        disconnect(): void {
          disconnected += 1;
        }
      }
      Reflect.set(globalThis, 'IntersectionObserver', StubIntersectionObserver);
      try {
        const { el, root } = mountComponent(SbcResponsiveImage, {
          props: { source: { src: 'https://img.example/poster.jpg', alt: 'Poster', widths: [320, 640] } },
        });
        assert.ok(root.innerHTML.includes('role="img"'));
        observerCallbacks.at(-1)?.([{ isIntersecting: true }]);
        assert.ok(root.innerHTML.includes('<picture>'));
        el.source = null;
        el.setAttribute('src', 'https://img.example/fallback.jpg');
        el.setAttribute('alt', 'Updated Poster');
        assert.ok(root.innerHTML.includes('Updated Poster'));
        el.disconnectedCallback();
        assert.ok(disconnected >= 1);
      } finally {
        Reflect.set(globalThis, 'IntersectionObserver', origIO);
      }
    });
  });
});

describe('SbcAccountMigration, SbcServerAdminConsole, SbcTrailerPreview, SbcCatalogFilterBar & Atomic Attributes', () => {
  describe('account migration and admin console workflows', () => {
    it('should switch between migrate, soft-register, and sso tabs and emit corresponding events', () => {
      const { el, root, dispatched } = mountComponent(SbcAccountMigration, {
        props: { legacyBrand: 'OldStream', statusMessage: 'Ready' },
      });
      assert.equal(el.mode, 'migrate');
      assert.equal(el.legacyBrand, 'OldStream');
      assert.equal(el.statusMessage, 'Ready');

      const migEmail = root.querySelector('#mig-email');
      const migPass = root.querySelector('#mig-pass');
      assert.ok(migEmail && migPass);
      migEmail.value = 'a@b.com';
      migPass.value = 'secret';
      root.querySelector('#btn-migrate')?.click();

      root.querySelector('button[data-mode="soft-register"]')?.click();
      const softEmail = root.querySelector('#soft-email');
      assert.ok(softEmail);
      softEmail.value = 'guest@b.com';
      root.querySelector('#btn-soft')?.click();
      root.querySelector('#btn-skip-soft')?.click();

      root.querySelector('button[data-mode="sso"]')?.click();
      root.querySelector('button[data-sso="apple"]')?.click();

      assert.deepEqual(
        dispatched.map((e) => e.detail.action),
        ['migrate', 'soft-register', 'skip-guest', 'sso'],
      );
    });

    it('should switch across all 8 admin console tabs and emit actions and hardware acceleration updates', () => {
      const { root, dispatched } = mountComponent(SbcServerAdminConsole, {
        props: {
          adminState: {
            serverName: 'HomeJF',
            users: [{ id: 'u1', name: 'Alice', isAdmin: true, disabled: false }],
            activeStreams: [{ sessionId: 's1', userName: 'Alice', title: 'Movie', playMethod: 'DirectPlay' }],
            hwAcceleration: 'vaapi',
            plugins: [{ id: 'p1', name: 'IntroSkipper', version: '1.0', installed: true }],
            scheduledTasks: [{ id: 't1', name: 'Scan', state: 'Idle' }],
            apiKeys: [{ appName: 'CLI', tokenPreview: 'abc...' }],
            logs: ['[INFO] Server ready'],
          },
        },
      });

      for (const tab of ['users', 'streams', 'transcoding', 'plugins', 'tasks', 'apikeys', 'logs', 'overview']) {
        root.querySelector(`button[data-tab="${tab}"]`)?.click();
        const opBtn = root.querySelector('button[data-op]');
        if (opBtn) opBtn.click();
        const hwSel = root.querySelector('#hw-accel');
        if (hwSel) {
          hwSel.value = 'nvenc';
          hwSel.dispatchEvent({ type: 'change', target: hwSel });
        }
      }

      assert.ok(dispatched.some((e) => e.detail.action === 'toggle-user'));
      assert.ok(dispatched.some((e) => e.detail.action === 'stop-stream'));
      assert.ok(dispatched.some((e) => e.detail.action === 'set-hw-accel' && e.detail.value === 'nvenc'));
      assert.ok(dispatched.some((e) => e.detail.action === 'uninstall-plugin'));
      assert.ok(dispatched.some((e) => e.detail.action === 'run-task'));
      assert.ok(dispatched.some((e) => e.detail.action === 'revoke-key'));
      assert.ok(dispatched.some((e) => e.detail.action === 'refresh-library'));
    });
  });

  describe('trailer preview, catalog filter bar, and atomic component attribute updates', () => {
    it('should toggle trailer preview playback, mute state, and clean up timers on disconnect', () => {
      const { el, root, dispatched } = mountComponent(SbcTrailerPreview, {
        props: {
          delayMs: 5,
          item: { itemId: 'm-1', title: 'Orbit', posterUrl: '/p.jpg', trailerUrl: '/t.mp4' },
        },
      });
      assert.equal(el.item?.itemId, 'm-1');
      root.querySelector('#btn-toggle')?.click();
      assert.ok(root.innerHTML.includes('<video'));
      root.querySelector('#btn-mute')?.click();
      root.querySelector('#btn-toggle')?.click();
      el.disconnectedCallback();

      assert.deepEqual(
        dispatched.map((e) => e.detail.action),
        ['start', 'mute-toggle', 'stop'],
      );
    });

    it('should emit updated filter criteria and reset defaults in SbcCatalogFilterBar', () => {
      const { el, root, dispatched } = mountComponent(SbcCatalogFilterBar, {
        props: { genres: ['all', 'Sci-Fi', 'Drama'], filters: { audio: 'sub' } },
      });
      assert.equal(el.filters.audio, 'sub');
      const selSort = root.querySelector('#f-sort');
      assert.ok(selSort);
      selSort.value = 'newest';
      selSort.dispatchEvent({ type: 'change' });
      assert.equal(dispatched[0]?.detail.sort, 'newest');

      root.querySelector('#btn-reset')?.click();
      assert.equal(dispatched[1]?.detail.sort, 'popular');
      assert.equal(el.filters.audio, 'all');
    });

    it('should react to attributeChangedCallback across atomic and primitive components', () => {
      const badge = mountComponent(SbcBadge, { attrs: { label: 'HD' } });
      badge.el.setAttribute('label', '4K');
      assert.ok(badge.root.innerHTML.includes('4K'));

      const progress = mountComponent(SbcProgressBar, { attrs: { value: '10', max: '100' } });
      progress.el.setAttribute('value', '80');
      assert.ok(progress.root.innerHTML.includes('80%'));

      const spinner = mountComponent(SbcSpinner, { attrs: { label: 'Wait' } });
      spinner.el.setAttribute('label', 'Loading');
      assert.ok(spinner.root.innerHTML.includes('Loading'));

      const qr = mountComponent(SbcQrCode, { attrs: { value: 'abc' } });
      qr.el.setAttribute('value', 'xyz');
      assert.ok(qr.root.innerHTML.includes('<svg'));

      const pager = mountComponent(SbcPaginationBar, { attrs: { page: '1', 'total-pages': '3' } });
      pager.el.setAttribute('page', '2');
      assert.ok(pager.root.innerHTML.includes('3'));

      const empty = mountComponent(SbcEmptyState, { attrs: { title: 'Empty' } });
      empty.el.setAttribute('title', 'Nothing here');
      assert.ok(empty.root.innerHTML.includes('Nothing here'));

      const confirm = mountComponent(SbcConfirmDialog, { attrs: { prompt: 'Sure?' } });
      confirm.el.setAttribute('prompt', 'Delete?');
      assert.ok(confirm.root.innerHTML.includes('Delete?'));

      const btn = mountComponent(SbcButton, { attrs: { label: 'Go', variant: 'primary' } });
      btn.el.setAttribute('disabled', 'true');
      btn.el.setAttribute('label', 'Disabled');
      assert.ok(btn.root.innerHTML.includes('Disabled'));

      const rating = mountComponent(SbcContentRatingBug, { attrs: { rating: 'TV-MA', advisories: 'Language' } });
      rating.el.setAttribute('rating', 'TV-PG');
      assert.ok(rating.root.innerHTML.includes('TV-PG'));

      const live = mountComponent(SbcLiveBadge, { attrs: { 'behind-sec': '0' } });
      live.el.setAttribute('behind-sec', '42');
      live.root.querySelector('button')?.click();
      assert.ok(live.dispatched.length >= 1);

      const skip = mountComponent(SbcSkipButton, { attrs: { label: 'Skip Intro' } });
      skip.el.setAttribute('label', 'Skip Recap');
      skip.root.querySelector('button')?.click();
      assert.ok(skip.dispatched.length >= 1);

      const qos = mountComponent(SbcQosHud, { props: { metrics: { bitrateKbps: 4800, resolution: '1080p', droppedFrames: 2, bufferHealthSec: 15, playMethod: 'DirectPlay' } } });
      assert.ok(qos.root.innerHTML.includes('4800'));
      qos.el.metrics = null;

      const subPrev = mountComponent(SbcSubtitlePreviewer);
      const fontSel = subPrev.root.querySelector('select');
      if (fontSel) {
        fontSel.value = 'large';
        fontSel.dispatchEvent({ type: 'change', target: fontSel });
      }

      const endSlate = mountComponent(SbcEndSlate, {
        props: {
          config: {
            nextItem: { id: 'ep-2', title: 'Next Episode', subtitle: 'S1 E2' },
            countdownSec: 5,
            recommendations: [{ id: 'rec-1', title: 'Recommended Show' }],
          },
        },
      });
      endSlate.root.querySelector('button[data-action="play-next"]')?.click();
      endSlate.root.querySelector('button[data-action="cancel"]')?.click();
      endSlate.el.disconnectedCallback?.();

      const paywall = mountComponent(SbcPaywallPlans, {
        props: {
          plans: [
            { id: 'free', name: 'Free', priceMonthly: '$0', features: ['SD'] },
            { id: 'pro', name: 'Pro', priceMonthly: '$9.99', priceAnnual: '$99', badge: 'Popular', features: ['4K'] },
          ],
        },
      });
      paywall.root.querySelector('button[data-billing]')?.click();
      paywall.root.querySelector('button[data-plan]')?.click();
      assert.ok(paywall.dispatched.length >= 1);

      assert.deepEqual(registerAllComponents(null), []);
      const defined = new Map<string, CustomElementConstructor>();
      const firstReg = registerAllComponents({
        get: (tag: string) => defined.get(tag),
        define: (tag: string, ctor: CustomElementConstructor) => { defined.set(tag, ctor); },
      });
      assert.ok(firstReg.length >= 40);
      const secondReg = registerAllComponents({
        get: (tag: string) => defined.get(tag),
        define: (tag: string, ctor: CustomElementConstructor) => { defined.set(tag, ctor); },
      });
      assert.equal(secondReg.length, 0);
    });
  });
});
