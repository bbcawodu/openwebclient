import type { SkipSegment } from '@openwebclient/backend-contract/types';
import type { ParsedBif } from '@openwebclient/media-core/bifParser';
import type { LibassSubtitleBridge } from '@openwebclient/media-core/jellyfin/assRendererBridge';
import type { QosMetrics, SubtitleCue } from '@openwebclient/media-core/types';
import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import type { BifThumbPreviewController } from './bifThumbPreview.ts';
import type { PlayerViewState } from './constants.ts';
import type { LoadPlayerMediaOptions } from './loadMediaController.ts';
import type { PlayerDriverLike } from './playerViewSync.ts';
import { formatTimecode, type PlayerElements } from './template.ts';

/** Internal host contract shared between `SbcVideoPlayer` and its event/loader controllers. */
export interface VideoPlayerHostLike extends EventTarget {
  _els: PlayerElements | null;
  _driver: PlayerDriverLike | null;
  _streamGatewayUrl?: string | null;
  _state: PlayerViewState;
  _cues: SubtitleCue[];
  _liveStartPosSec?: number | null;
  _streamTextTracks?: string[];
  _unbindTracks?: (() => void) | null;
  _skipSegments?: SkipSegment[];
  _autoSkipIntros?: boolean;
  _assBridge?: LibassSubtitleBridge | null;
  _bif: ParsedBif | null;
  _bifPreview: BifThumbPreviewController;
  _qos: QosMetrics | null;
  _errorMessage: string;
  loadMedia?(options: LoadPlayerMediaOptions): Promise<unknown>;
  ensureDom(): void;
  updateTimeline(): void;
  updateCaption(): void;
  updateStatusAndButtons(): void;
  updateBanners(): void;
  updateQos(): void;
  updateView(): void;
}

export function bindControlEvents({
  host,
  els,
}: {
  host: VideoPlayerHostLike;
  els: PlayerElements;
}): void {
  const { video } = els;

  els.stage.querySelectorAll('button[data-cmd]').forEach((btn) => {
    btn.addEventListener('click', function onCommandButtonClick() {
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

  els.scrubber.addEventListener('input', function onScrubberInput() {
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
        if (thumbUrl) {
          els.scrubThumb.src = thumbUrl;
          els.scrubThumb.style.display = 'block';
        } else {
          els.scrubThumb.style.display = 'none';
        }
      }

      const text = `Trickplay Frame #${frame.index} @ ${formatTimecode(frame.timestampSec)} (${frame.length}B)`;
      if (els.scrubLabel) els.scrubLabel.textContent = text;
      else els.scrubPreview.textContent = text;
    }
    emitComponentEvent(host, 'sbc-player-action', { command: 'seek', positionSec: targetSec });
  });

  els.scrubber.addEventListener('change', () => {
    els.scrubPreview.style.display = 'none';
  });

  els.btnMute.addEventListener('click', () => {
    video.muted = !video.muted;
    els.btnMute.textContent = video.muted ? 'Unmute' : 'Mute';
  });

  els.volSlider.addEventListener('input', () => {
    const vol = Number(els.volSlider.value);
    video.volume = vol;
    video.muted = vol === 0;
    els.btnMute.textContent = video.muted ? 'Unmute' : 'Mute';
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

  els.btnPip.addEventListener('click', () => {
    void host._driver?.requestPictureInPicture().catch(() => {});
  });

  els.btnFs.addEventListener('click', () => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
    } else {
      void els.stage.requestFullscreen?.().catch(() => {});
    }
  });

  els.networkUrlForm?.addEventListener('submit', (e: Event) => {
    e.preventDefault();
    const url = els.networkUrlInput?.value?.trim() ?? '';
    if (!url) return;

    emitComponentEvent(host, 'sbc-player-open-url', { url });
    void host.loadMedia?.({
      streamUrl: url,
      autoplay: true,
      streamGatewayUrl: host._streamGatewayUrl ?? null,
    });
  });

  els.stage.addEventListener('keydown', (e: KeyboardEvent) => {
    const tag = (e.target as { tagName?: string } | null)?.tagName?.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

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
