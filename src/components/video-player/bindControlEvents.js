import { emitComponentEvent } from '../domUtils.js';
import { formatTimecode } from './template.js';

export function bindControlEvents({ host, els }) {
  const { video } = els;

  els.stage.querySelectorAll('button[data-cmd]').forEach((btn) => {
    btn.addEventListener('click', function onCommandButtonClick() {
      const cmd = btn.getAttribute('data-cmd');
      if (cmd === 'toggle-play' && (video.src || host._driver)) {
        video.paused ? video.play?.().catch(() => {}) : video.pause?.();
      } else if (cmd === 'seek-back') {
        video.currentTime = Math.max(
          0,
          (video.currentTime || host._state.positionSec) - 10,
        );
      } else if (cmd === 'seek-forward') {
        video.currentTime = (video.currentTime || host._state.positionSec) + 10;
      }
      emitComponentEvent(host, 'sbc-player-action', { command: cmd });
    });
  });

  els.scrubber.addEventListener('input', function onScrubberInput() {
    if (host._state.status === 'ad-break') return;
    const targetSec = Number(els.scrubber.value) || 0;
    video.currentTime = targetSec;
    host._state = { ...host._state, positionSec: targetSec };
    host.updateTimeline();
    host.updateCaption();
    const frame = host._bif?.getFrameAt(targetSec);
    if (frame) {
      els.scrubPreview.style.display = 'block';
      els.scrubPreview.textContent = `Trickplay Frame #${frame.index} @ ${formatTimecode(frame.timestampSec)} (${frame.length}B)`;
    }
    emitComponentEvent(host, 'sbc-player-action', {
      command: 'seek',
      positionSec: targetSec,
    });
  });

  els.scrubber.addEventListener('change', function onScrubberChange() {
    els.scrubPreview.style.display = 'none';
  });

  els.btnMute.addEventListener('click', function onMuteToggle() {
    video.muted = !video.muted;
    els.btnMute.textContent = video.muted ? 'Unmute' : 'Mute';
  });

  els.volSlider.addEventListener('input', function onVolumeChange() {
    const vol = Number(els.volSlider.value);
    video.volume = vol;
    video.muted = vol === 0;
    els.btnMute.textContent = video.muted ? 'Unmute' : 'Mute';
  });

  els.selRate.addEventListener('change', function onRateChange() {
    const rate = Number(els.selRate.value) || 1;
    video.playbackRate = rate;
    host._driver?.setRate(rate);
    host._state = { ...host._state, playbackRate: rate };
    emitComponentEvent(host, 'sbc-player-action', {
      command: 'set-rate',
      rate,
    });
  });

  els.selAudio.addEventListener('change', function onAudioTrackChange() {
    const lang = els.selAudio.value;
    host._driver?.selectAudioTrack(lang);
    host._state = { ...host._state, audioTrack: lang };
    emitComponentEvent(host, 'sbc-player-action', {
      command: 'set-audio',
      audioTrack: lang,
    });
  });

  els.selSub.addEventListener('change', function onSubtitleTrackChange() {
    const lang = els.selSub.value;
    host._driver?.selectTextTrack(lang);
    host._state = { ...host._state, subtitleTrack: lang };
    host.updateCaption();
    emitComponentEvent(host, 'sbc-player-action', {
      command: 'set-subtitle',
      subtitleTrack: lang,
    });
  });

  els.btnPip.addEventListener('click', function onPipClick() {
    host._driver?.requestPictureInPicture().catch(() => {});
  });

  els.btnFs.addEventListener('click', function onFullscreenClick() {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      els.stage.requestFullscreen?.().catch(() => {});
    }
  });

  els.stage.addEventListener('keydown', function onStageKeydown(e) {
    if (e.key === ' ' || e.key === 'k') {
      e.preventDefault();
      els.btnPlay.click();
    } else if (e.key === 'm') {
      els.btnMute.click();
    } else if (e.key === 'f') {
      els.btnFs.click();
    }
  });
}
