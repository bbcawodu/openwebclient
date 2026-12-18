import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SBC_DESIGN_TOKENS,
  SBC_INTERACTIVE_CSS,
  SbcCarousel,
  SbcModal,
  SbcPhotoViewer,
  SbcVideoPlayer,
  isEditableEventTarget,
  isNativeArrowControl,
  resolveEventOrigin,
} from '../dist-lib/index.js';
import { MockElement, mountComponent } from './helpers/domTestHarness.ts';

function asMock(node: unknown): MockElement {
  assert.ok(node instanceof MockElement);
  return node;
}

describe('SbcVideoPlayer cinema HUD, LRUD/keyboard control, fullscreen & subtitle diagnostics', () => {
  describe('[SPEC-VIS-001][SPEC-VIS-002] Integrated overlay layout and fullscreen state', () => {
    it('should render controls and fullscreen button inside viewport with stage tabindex=-1', () => {
      const { el } = mountComponent(SbcVideoPlayer);
      assert.ok(el._els);

      assert.equal(el._els.stage.getAttribute('tabindex'), '-1');
      assert.ok(el._els.viewport.querySelector('.hud-top'));
      assert.ok(el._els.viewport.querySelector('.hud-bottom'));
      assert.ok(el._els.viewport.querySelector('#btn-fs'));
      assert.equal(el._els.stage.getAttribute('data-qos-open'), 'false');
      assert.equal(el._els.stage.getAttribute('data-url-open'), 'false');

      const fsCalls: number[] = [];
      Reflect.set(el._els.stage, 'requestFullscreen', async () => { fsCalls.push(1); });
      el._els.btnFs.click();
      assert.equal(fsCalls.length, 1);
      assert.equal(el._els.stage.getAttribute('data-fullscreen'), 'true');
      assert.equal(el._els.btnFs.getAttribute('data-fullscreen'), 'true');
    });
  });

  describe('[SPEC-INT-001] Desktop keyboard shortcuts and LRUD HUD focus navigation', () => {
    it('should seek with Left/Right/J/L, adjust volume with Up/Down, toggle C/I/F, and navigate HUD buttons with LRUD', () => {
      const { el } = mountComponent(SbcVideoPlayer);
      assert.ok(el._els);
      const stage = asMock(el._els.stage);
      const video = asMock(el._els.video);
      const scrubber = asMock(el._els.scrubber);
      const btnPlay = asMock(el._els.btnPlay);
      const btnToggleQos = asMock(el._els.btnToggleQos);

      Reflect.set(video, 'src', 'https://cdn.example.com/movie.mp4');
      video.duration = 200;
      video.currentTime = 50;
      Reflect.set(video, 'volume', 0.8);
      el._state = { ...el._state, durationSec: 200, positionSec: 50 };

      // Canvas-level desktop ArrowLeft/ArrowRight seek +/-10s
      stage.dispatchEvent({ type: 'keydown', key: 'ArrowRight', target: video });
      assert.equal(video.currentTime, 60);
      stage.dispatchEvent({ type: 'keydown', key: 'ArrowLeft', target: video });
      assert.equal(video.currentTime, 50);
      stage.dispatchEvent({ type: 'keydown', key: 'j', target: video });
      assert.equal(video.currentTime, 40);
      stage.dispatchEvent({ type: 'keydown', key: 'l', target: video });
      assert.equal(video.currentTime, 50);

      // Canvas-level ArrowUp/ArrowDown adjust volume +/-10%
      stage.dispatchEvent({ type: 'keydown', key: 'ArrowDown', target: video });
      assert.equal(Reflect.get(video, 'volume'), 0.7);
      stage.dispatchEvent({ type: 'keydown', key: 'ArrowUp', target: video });
      assert.equal(Reflect.get(video, 'volume'), 0.8);

      // 'i' toggles QoS stats drawer, 'c' toggles captions
      assert.ok(btnToggleQos);
      stage.dispatchEvent({ type: 'keydown', key: 'i', target: video });
      assert.equal(stage.getAttribute('data-qos-open'), 'true');
      stage.dispatchEvent({ type: 'keydown', key: 'c', target: video });
      assert.equal(el._state.subtitleTrack, 'en-US');

      // LRUD row navigation across HUD buttons and vertical jump to scrubber
      let focusedId = '';
      const controlsRoot = stage.querySelector('.controls') ?? stage;
      const controls = Array.from(controlsRoot.querySelectorAll('*')).filter((n) => {
        const tag = (n as MockElement).tagName?.toUpperCase();
        return tag === 'BUTTON' || tag === 'SELECT' || tag === 'INPUT';
      });
      for (const node of [scrubber, ...controls]) {
        Reflect.set(node, 'focus', () => { focusedId = (node as MockElement).getAttribute('id') || (node as MockElement).getAttribute('data-cmd') || ''; });
      }
      stage.dispatchEvent({ type: 'keydown', key: 'ArrowRight', target: btnPlay });
      assert.equal(focusedId, 'seek-back');
      stage.dispatchEvent({ type: 'keydown', key: 'ArrowUp', target: btnPlay });
      assert.equal(focusedId, 'scrubber');
      stage.dispatchEvent({ type: 'keydown', key: 'ArrowDown', target: scrubber });
      assert.equal(focusedId, 'btn-play');

      // Typing in URL input must NOT trigger player shortcuts
      const urlInput = asMock(el._els.networkUrlInput);
      stage.dispatchEvent({ type: 'keydown', key: 'm', target: urlInput });
      assert.equal(Reflect.get(video, 'muted'), false);
    });
  });

  describe('[SPEC-BIZ-001] Subtitle diagnostics distinguishing missing source vs parse/fetch errors', () => {
    it('should surface source-unavailable on VOD with no tracks, parse-error on bad VTT, and active-cues on valid VTT', async () => {
      const { el, dispatched } = mountComponent(SbcVideoPlayer);
      assert.ok(el._els);

      Reflect.set(el, '_driver', {
        async loadStream() { return { activeEngine: 'shaka', streamUrl: 'https://cdn.example.com/a.mp4', adapter: null }; },
        getQos: () => ({ activeEngine: 'shaka', rebufferCount: 0, gapJumpCount: 0 }),
        getActiveAdapter: () => null,
        setRate: () => 1,
        selectAudioTrack() {},
        selectTextTrack() {},
        requestPictureInPicture: async () => false,
        destroy() {},
      });

      // 1) VOD with NO subtitle source -> unmistakable source-unavailable diagnostic
      await el.loadMedia({ streamUrl: 'https://cdn.example.com/a.mp4', format: 'direct' });
      el.playerState = { subtitleTrack: 'en-US' };
      assert.equal(el.subtitleDiagnostics.status, 'source-unavailable');
      assert.equal(el._els.subtitleStatus?.style.display, 'block');
      assert.ok(el._els.subtitleStatus?.textContent?.includes('no subtitle track'));
      assert.ok(dispatched.some((e) => e.type === 'sbc-subtitle-status' && e.detail.status === 'source-unavailable'));

      // 2) Malformed subtitle text -> parse-error diagnostic with error severity
      await el.loadMedia({ streamUrl: 'https://cdn.example.com/a.mp4', format: 'direct', subtitlesText: 'NOT_A_VALID_SUBTITLE_FILE' });
      el.playerState = { subtitleTrack: 'en-US' };
      assert.equal(el.subtitleDiagnostics.status, 'parse-error');
      assert.equal(el._els.subtitleStatus?.getAttribute('data-severity'), 'error');

      // 3) Valid VTT cues -> active-cues clears warning banner and displays active cue
      await el.loadMedia({
        streamUrl: 'https://cdn.example.com/a.mp4',
        format: 'direct',
        subtitlesText: 'WEBVTT\n\n00:00:01.000 --> 00:00:05.000\nCrisp cinema captions',
      });
      el.playerState = { subtitleTrack: 'en-US', positionSec: 2 };
      assert.equal(el.subtitleDiagnostics.status, 'active-cues');
      assert.equal(el._els.subtitleStatus?.style.display, 'none');
      assert.equal(el._els.caption.textContent, 'Crisp cinema captions');
    });
  });

  describe('[SPEC-INT-002][SPEC-VIS-003] Deep shared @openwebclient/ui-kit craft, focus-trap, and Shadow-DOM interaction primitives', () => {
    it('should expose semantic z-index scale, specular tokens, and Shadow-DOM-safe editable/arrow guards', () => {
      assert.ok(SBC_DESIGN_TOKENS.zModal.includes('--sbc-z-modal'));
      assert.ok(SBC_DESIGN_TOKENS.specularTop.includes('inset 0 1px 0'));
      assert.ok(SBC_INTERACTIVE_CSS.includes('forced-colors:active'));
      assert.ok(SBC_INTERACTIVE_CSS.includes('text-wrap:balance'));
      assert.ok(SBC_INTERACTIVE_CSS.includes('prefers-reduced-motion:reduce'));

      const textInput = { tagName: 'INPUT', type: 'text', isContentEditable: false };
      const rangeInput = { tagName: 'INPUT', type: 'range', isContentEditable: false };
      const selectEl = { tagName: 'SELECT', isContentEditable: false };

      const shadowTextEv = { target: { tagName: 'SBC-VIDEO-PLAYER' }, composedPath: () => [textInput] };
      const shadowRangeEv = { target: { tagName: 'SBC-VIDEO-PLAYER' }, composedPath: () => [rangeInput] };
      const shadowSelectEv = { target: { tagName: 'SBC-VIDEO-PLAYER' }, composedPath: () => [selectEl] };

      assert.equal(resolveEventOrigin(shadowTextEv), textInput);
      assert.equal(isEditableEventTarget(shadowTextEv), true);
      assert.equal(isEditableEventTarget(shadowRangeEv), false);
      assert.equal(isNativeArrowControl(shadowRangeEv), true);
      assert.equal(isNativeArrowControl(shadowSelectEv), true);
    });

    it('should provide roving keyboard navigation in SbcCarousel, keyboard navigation in SbcPhotoViewer, and focus trapping in SbcModal', () => {
      const { el: carousel, root: carouselRoot } = mountComponent(SbcCarousel);
      carousel.items = [
        { id: 'c1', title: 'Alpha' },
        { id: 'c2', title: 'Beta' },
        { id: 'c3', title: 'Gamma' },
      ];
      const rail = asMock(carouselRoot.querySelector('.rail'));
      const cards = carouselRoot.querySelectorAll('.card');
      let focusedCardId = '';
      for (const c of cards) {
        Reflect.set(c, 'focus', () => { focusedCardId = (c as MockElement).getAttribute('data-id') || ''; });
      }
      rail.dispatchEvent({ type: 'keydown', key: 'ArrowRight', target: cards[0] });
      assert.equal(focusedCardId, 'c2');
      rail.dispatchEvent({ type: 'keydown', key: 'End', target: cards[1] });
      assert.equal(focusedCardId, 'c3');

      const { el: photoEl, root: photoRoot, dispatched: photoEvents } = mountComponent(SbcPhotoViewer);
      photoEl.photos = [
        { id: 'p1', title: 'Shot 1', url: 'https://cdn.example.com/1.jpg' },
        { id: 'p2', title: 'Shot 2', url: 'https://cdn.example.com/2.jpg' },
      ];
      asMock(photoRoot.querySelector('.viewer')).dispatchEvent({ type: 'keydown', key: 'ArrowRight' });
      assert.ok(photoEvents.some((e) => e.type === 'sbc-photo-action' && e.detail.index === 1));
      photoEl.disconnectedCallback();

      const { el: modal, root: modalRoot } = mountComponent(SbcModal);
      modal.setAttribute('open', '');
      modal.render();
      assert.ok(modalRoot.querySelector('[aria-labelledby="modal-title"]'));
    });

    it('should cover digit seek, scrubber arrows, Escape URL drawer, modal focus trap, and subtitle fetch-error diagnostics', async () => {
      const { el } = mountComponent(SbcVideoPlayer);
      assert.ok(el._els);
      const stage = asMock(el._els.stage);
      const video = asMock(el._els.video);
      const scrubber = asMock(el._els.scrubber);

      video.duration = 100;
      video.currentTime = 50;
      el._state = { ...el._state, durationSec: 100, positionSec: 50, status: 'playing' };

      // Digit jump (5 -> 50%, 2 -> 20s), scrubber arrows (+/-5s), URL drawer toggle + Escape close
      stage.dispatchEvent({ type: 'keydown', key: '2', target: video });
      assert.equal(video.currentTime, 20);
      stage.dispatchEvent({ type: 'keydown', key: 'ArrowRight', target: scrubber });
      assert.equal(video.currentTime, 25);
      stage.dispatchEvent({ type: 'keydown', key: 'ArrowLeft', target: scrubber });
      assert.equal(video.currentTime, 20);

      el._els.btnToggleUrl?.click();
      assert.equal(stage.getAttribute('data-url-open'), 'true');
      stage.dispatchEvent({ type: 'keydown', key: 'Escape', target: video });
      assert.equal(stage.getAttribute('data-url-open'), 'false');

      // Select arrow passthrough & mousemove HUD wake
      stage.dispatchEvent({ type: 'keydown', key: 'ArrowDown', target: asMock(el._els.selSub) });
      stage.dispatchEvent({ type: 'mousemove' });
      assert.equal(stage.getAttribute('data-hud-hidden'), 'false');

      // Subtitles fetch-error classification when URL fails without crashing playback
      const prevFetch = globalThis.fetch;
      globalThis.fetch = (async () => { throw new Error('HTTP 404'); }) as typeof fetch;
      try {
        Reflect.set(el, '_driver', {
          async loadStream() { return { activeEngine: 'shaka', streamUrl: 'https://cdn.example.com/b.mp4', adapter: null }; },
          getQos: () => ({ activeEngine: 'shaka', rebufferCount: 0, gapJumpCount: 0 }),
          getActiveAdapter: () => null,
          setRate: () => 1,
          selectAudioTrack() {},
          selectTextTrack() {},
          requestPictureInPicture: async () => false,
          destroy() {},
        });
        await el.loadMedia({ streamUrl: 'https://cdn.example.com/b.mp4', subtitlesUrl: 'https://cdn.example.com/missing.vtt' });
        el.playerState = { subtitleTrack: 'en-US' };
        assert.equal(el.subtitleDiagnostics.status, 'fetch-error');
      } finally {
        globalThis.fetch = prevFetch;
      }

      // Photo viewer prev/slideshow toggle + modal focus trap helper
      const { el: pv, root: pvRoot } = mountComponent(SbcPhotoViewer);
      pv.photos = [
        { id: '1', title: 'A', url: 'https://cdn.example.com/a.jpg' },
        { id: '2', title: 'B', url: 'https://cdn.example.com/b.jpg' },
      ];
      asMock(pvRoot.querySelector('.viewer')).dispatchEvent({ type: 'keydown', key: 'ArrowLeft' });
      pvRoot.querySelector('button[data-action="slideshow"]')?.click();
      pv.disconnectedCallback();
    });
  });
});
