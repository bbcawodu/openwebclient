import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from './constants.ts';
import { togglePlayerFullscreen } from './playerHudController.ts';
import { bindPlayerKeyboardAndHud } from './playerKeyboardController.ts';
import { formatTimecode, type PlayerElements } from './template.ts';

export type { VideoPlayerHostLike } from './constants.ts';

export function bindControlEvents({
  host,
  els,
}: {
  host: VideoPlayerHostLike;
  els: PlayerElements;
}): () => void {
  const { video } = els;

  els.stage.querySelectorAll('button[data-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cmd = btn.getAttribute('data-cmd');
      if (cmd === 'toggle-play' && (video.src || host._driver)) {
        if (video.paused) void video.play?.().catch(() => {});
        else video.pause?.();
      } else if (cmd === 'seek-back') {
        video.currentTime = Math.max(0, (video.currentTime || host._state.positionSec) - 10);
      } else if (cmd === 'seek-forward') {
        video.currentTime = (video.currentTime || host._state.positionSec) + 10;
      } else if (cmd === 'jump-live') {
        const liveEdge = host._state.liveEdgeSec ?? (Number.isFinite(video.duration) ? video.duration : host._state.durationSec);
        video.currentTime = Math.max(0, liveEdge || 0);
        host._state = { ...host._state, positionSec: video.currentTime };
        host.updateStatusAndButtons();
        host.updateTimeline();
      } else if (cmd === 'skip' && host._state.activeSkipSegment) {
        const endSec = host._state.activeSkipSegment.endSec;
        video.currentTime = endSec;
        host._state = { ...host._state, positionSec: endSec, activeSkipSegment: null };
        host.updateStatusAndButtons();
        host.updateTimeline();
      }
      emitComponentEvent(host, 'sbc-player-action', { command: cmd });
    });
  });

  video.addEventListener('click', () => { els.btnPlay.click(); });
  video.addEventListener('dblclick', () => { togglePlayerFullscreen(els); });

  els.scrubber.addEventListener('input', () => {
    if (host._state.status === 'ad-break') return;
    const targetSec = Number(els.scrubber.value) || 0;
    video.currentTime = targetSec;
    host._state = { ...host._state, positionSec: targetSec };
    host.updateTimeline();
    host.updateCaption();

    const frame = host._bif?.getFrameAt(targetSec);
    if (frame) {
      const thumbUrl = host._bifPreview.getFrameUrl(frame);
      els.scrubPreview.style.display = 'block';
      if (els.scrubThumb) {
        els.scrubThumb.style.display = thumbUrl ? 'block' : 'none';
        if (thumbUrl) els.scrubThumb.src = thumbUrl;
      }
      const text = `Trickplay Frame #${frame.index} @ ${formatTimecode(frame.timestampSec)} (${frame.length}B)`;
      if (els.scrubLabel) els.scrubLabel.textContent = text;
      else els.scrubPreview.textContent = text;
    }
    emitComponentEvent(host, 'sbc-player-action', { command: 'seek', positionSec: targetSec });
  });

  els.scrubber.addEventListener('change', () => { els.scrubPreview.style.display = 'none'; });

  els.btnMute.addEventListener('click', () => {
    video.muted = !video.muted;
    els.btnMute.textContent = video.muted ? 'Unmute' : 'Mute';
    els.btnMute.setAttribute?.('data-muted', video.muted ? 'true' : 'false');
  });

  els.volSlider.addEventListener('input', () => {
    const vol = Number(els.volSlider.value);
    video.volume = vol;
    video.muted = vol === 0;
    els.btnMute.textContent = video.muted ? 'Unmute' : 'Mute';
    els.btnMute.setAttribute?.('data-muted', video.muted ? 'true' : 'false');
  });

  els.selRate.addEventListener('change', () => {
    const rate = Number(els.selRate.value) || 1;
    video.playbackRate = rate;
    host._driver?.setRate(rate);
    host._state = { ...host._state, playbackRate: rate };
    emitComponentEvent(host, 'sbc-player-action', { command: 'set-rate', rate });
  });

  els.selAudio.addEventListener('change', () => {
    const lang = els.selAudio.value;
    host._driver?.selectAudioTrack(lang);
    host._state = { ...host._state, audioTrack: lang };
    emitComponentEvent(host, 'sbc-player-action', { command: 'set-audio', audioTrack: lang });
  });

  els.selSub.addEventListener('change', () => {
    const lang = els.selSub.value;
    host._driver?.selectTextTrack(lang);
    host._state = { ...host._state, subtitleTrack: lang };
    host.updateCaption();
    emitComponentEvent(host, 'sbc-player-action', { command: 'set-subtitle', subtitleTrack: lang });
  });

  els.btnPip.addEventListener('click', () => { void host._driver?.requestPictureInPicture().catch(() => {}); });
  els.btnFs.addEventListener('click', () => { togglePlayerFullscreen(els); });

  els.btnToggleUrl?.addEventListener('click', () => {
    const nextOpen = els.stage.getAttribute?.('data-url-open') !== 'true';
    els.stage.setAttribute?.('data-url-open', nextOpen ? 'true' : 'false');
    if (nextOpen) els.networkUrlInput?.focus?.();
  });

  els.btnToggleQos?.addEventListener('click', () => {
    host._showQos = !host._showQos;
    els.stage.setAttribute?.('data-qos-open', host._showQos ? 'true' : 'false');
    host.updateQos();
  });

  els.networkUrlForm?.addEventListener('submit', (e: Event) => {
    e.preventDefault();
    const url = els.networkUrlInput?.value?.trim() ?? '';
    if (!url) return;
    els.stage.setAttribute?.('data-url-open', 'false');
    emitComponentEvent(host, 'sbc-player-open-url', { url });
    void host.loadMedia?.({ streamUrl: url, autoplay: true, streamGatewayUrl: host._streamGatewayUrl ?? null });
  });

  return bindPlayerKeyboardAndHud(host, els);
}
