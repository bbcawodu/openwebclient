import { parseBif } from '../../media/bifParser.js';
import {
  formatSubtitleStyleCss,
  getActiveCues,
  parseSubtitles,
} from '../../media/subtitleParser.js';
import { createVideoElementDriver } from '../../media/videoElementDriver.js';
import { BaseElement, emitComponentEvent, ensureShadowRoot } from '../domUtils.js';
import { formatTimecode, queryPlayerElements, renderPlayerMarkup } from './template.js';

const DEFAULT_PLAYER_STATE = {
  status: 'idle',
  item: { title: 'No Media Loaded' },
  positionSec: 0,
  durationSec: 0,
  playbackRate: 1,
  playMethod: 'DirectStream',
  audioTrack: 'en-US',
  audioTracks: ['en-US'],
  subtitleTrack: 'off',
  subtitleTracks: ['off', 'en-US'],
  subtitleStyle: { fontSize: 'medium', backgroundOpacity: 0.75, edgeStyle: 'drop-shadow' },
  isLive: false,
  activeSkipSegment: null,
  activeAdBreak: null,
  upNextItem: null,
  upNextCountdownSec: 0,
};

function syncSelectOptions(selectEl, list, selected, prefix) {
  const signature = list.join('|');
  if (selectEl.getAttribute('data-sig') !== signature) {
    selectEl.setAttribute('data-sig', signature);
    selectEl.innerHTML = '';
    for (const value of list) {
      const opt = document.createElement('option');
      opt.value = value;
      opt.textContent = `${prefix}: ${value}`;
      selectEl.appendChild(opt);
    }
  }
  selectEl.value = selected;
}

/**
 * Persistent `<sbc-video-player>` Web Component powered by Google Shaka Player
 * (`createVideoElementDriver`) with live caption sync, BIF trickplay scrubbing,
 * interactive controls, keyboard shortcuts, and QoS HUD.
 */
export class SbcVideoPlayer extends BaseElement {
  constructor() {
    super();
    this._mounted = false;
    this._els = null;
    this._driver = null;
    this._state = { ...DEFAULT_PLAYER_STATE };
    this._cues = [];
    this._bif = null;
    this._manualCaption = '';
    this._qos = null;
    this._errorMessage = '';
    this._showQos = true;
  }

  set playerState(val) {
    this._state = { ...this._state, ...(val || {}) };
    this.updateView();
  }

  get playerState() {
    return this._state;
  }

  set activeCaption(text) {
    this._manualCaption = text || '';
    this.updateCaption();
  }

  set qosMetrics(val) {
    this._qos = val || null;
    this.updateQos();
  }

  connectedCallback() {
    this.ensureDom();
    this.updateView();
  }

  disconnectedCallback() {
    if (this._driver) {
      this._driver.destroy();
      this._driver = null;
    }
  }

  getVideoElement() {
    this.ensureDom();
    return this._els?.video || null;
  }

  async loadMedia({
    streamUrl,
    format = 'direct',
    drm = null,
    deviceContext = null,
    eventBus = null,
    shakaModule = null,
    subtitlesText = null,
    subtitlesUrl = null,
    bifBuffer = null,
    autoplay = false,
  } = {}) {
    this.ensureDom();
    if (!this._els?.video || !streamUrl) return null;

    this._errorMessage = '';
    if (subtitlesText) {
      this._cues = parseSubtitles(subtitlesText);
    } else if (subtitlesUrl && typeof fetch === 'function') {
      const res = await fetch(subtitlesUrl).catch(() => null);
      this._cues = res?.ok ? parseSubtitles(await res.text()) : [];
    }

    if (bifBuffer) {
      try {
        this._bif = parseBif(bifBuffer);
      } catch {
        this._bif = null;
      }
    }

    if (!this._driver) {
      this._driver = createVideoElementDriver({
        videoElement: this._els.video,
        deviceContext,
        eventBus,
        shakaModule,
      });
    }

    try {
      const result = await this._driver.loadStream({ streamUrl, format, drm, autoplay });
      this._qos = this._driver.getQos();
      const shakaLangs = result.adapter?.getAudioLanguages?.();
      if (Array.isArray(shakaLangs) && shakaLangs.length > 0) {
        this._state = { ...this._state, audioTracks: shakaLangs };
      }
      this.updateView();
      return result;
    } catch (err) {
      this._errorMessage = err instanceof Error ? err.message : String(err);
      this.updateView();
      return null;
    }
  }

  ensureDom() {
    if (this._mounted) return;
    const root = ensureShadowRoot(this);
    if (!root) return;

    root.innerHTML = renderPlayerMarkup();
    this._els = queryPlayerElements(root);
    this.bindVideoEvents();
    this.bindControlEvents();
    this._mounted = true;
  }

  bindVideoEvents() {
    const { video } = this._els;
    video.addEventListener('timeupdate', () => {
      const pos = video.currentTime || 0;
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : this._state.durationSec;
      this._state = { ...this._state, positionSec: pos, durationSec: dur };
      this.updateTimeline();
      this.updateCaption();
      emitComponentEvent(this, 'sbc-player-timeupdate', { positionSec: pos, durationSec: dur });
    });

    video.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        this._state = { ...this._state, durationSec: video.duration };
        this.updateTimeline();
      }
    });

    video.addEventListener('play', () => {
      this._state = { ...this._state, status: 'playing' };
      this._qos = this._driver?.getQos?.() || this._qos;
      this.updateStatusAndButtons();
      this.updateQos();
    });

    video.addEventListener('pause', () => {
      if (this._state.status !== 'ad-break') {
        this._state = { ...this._state, status: 'paused' };
        this.updateStatusAndButtons();
      }
    });

    video.addEventListener('error', () => {
      this._errorMessage = video.error?.message || `Media decode error (code ${video.error?.code ?? 'unknown'})`;
      this.updateBanners();
    });
  }

  bindControlEvents() {
    const els = this._els;
    const { video } = els;

    els.stage.querySelectorAll('button[data-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cmd = btn.getAttribute('data-cmd');
        if (cmd === 'toggle-play' && (video.src || this._driver)) {
          video.paused ? video.play?.().catch(() => {}) : video.pause?.();
        } else if (cmd === 'seek-back') {
          video.currentTime = Math.max(0, (video.currentTime || this._state.positionSec) - 10);
        } else if (cmd === 'seek-forward') {
          video.currentTime = (video.currentTime || this._state.positionSec) + 10;
        }
        emitComponentEvent(this, 'sbc-player-action', { command: cmd });
      });
    });

    els.scrubber.addEventListener('input', () => {
      if (this._state.status === 'ad-break') return;
      const targetSec = Number(els.scrubber.value) || 0;
      video.currentTime = targetSec;
      this._state = { ...this._state, positionSec: targetSec };
      this.updateTimeline();
      this.updateCaption();
      const frame = this._bif?.getFrameAt(targetSec);
      if (frame) {
        els.scrubPreview.style.display = 'block';
        els.scrubPreview.textContent = `Trickplay Frame #${frame.index} @ ${formatTimecode(frame.timestampSec)} (${frame.length}B)`;
      }
      emitComponentEvent(this, 'sbc-player-action', { command: 'seek', positionSec: targetSec });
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
      this._driver?.setRate(rate);
      this._state = { ...this._state, playbackRate: rate };
      emitComponentEvent(this, 'sbc-player-action', { command: 'set-rate', rate });
    });

    els.selAudio.addEventListener('change', () => {
      const lang = els.selAudio.value;
      this._driver?.selectAudioTrack(lang);
      this._state = { ...this._state, audioTrack: lang };
      emitComponentEvent(this, 'sbc-player-action', { command: 'set-audio', audioTrack: lang });
    });
    els.selSub.addEventListener('change', () => {
      const lang = els.selSub.value;
      this._driver?.selectTextTrack(lang);
      this._state = { ...this._state, subtitleTrack: lang };
      this.updateCaption();
      emitComponentEvent(this, 'sbc-player-action', { command: 'set-subtitle', subtitleTrack: lang });
    });

    els.btnPip.addEventListener('click', () => this._driver?.requestPictureInPicture().catch(() => {}));
    els.btnFs.addEventListener('click', () => {
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      } else {
        els.stage.requestFullscreen?.().catch(() => {});
      }
    });

    els.stage.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'k') {
        e.preventDefault();
        els.btnPlay.click();
      } else if (e.key === 'm') els.btnMute.click();
      else if (e.key === 'f') els.btnFs.click();
    });
  }

  updateTimeline() {
    if (!this._els) return;
    const pos = this._state.positionSec || 0;
    const dur = this._state.durationSec || 0;
    this._els.timeCurrent.textContent = formatTimecode(pos);
    this._els.timeDuration.textContent = dur > 0 ? formatTimecode(dur) : '--:--';
    this._els.scrubber.max = String(dur > 0 ? dur : 100);
    this._els.scrubber.value = String(Math.min(dur > 0 ? dur : 100, pos));
  }

  updateCaption() {
    if (!this._els) return;
    const el = this._els.caption;
    let text = this._manualCaption;
    if (!text && this._state.subtitleTrack && this._state.subtitleTrack !== 'off' && this._cues.length > 0) {
      text = getActiveCues(this._cues, this._state.positionSec || 0)
        .map((c) => c.text)
        .join('\n');
    }
    if (!text) {
      el.style.display = 'none';
      el.textContent = '';
      return;
    }
    const css = formatSubtitleStyleCss(this._state.subtitleStyle);
    el.style.display = 'block';
    el.style.fontSize = css.fontSize;
    el.style.backgroundColor = css.backgroundColor;
    el.style.textShadow = css.textShadow;
    el.style.color = css.color;
    el.textContent = text;
  }

  updateStatusAndButtons() {
    if (!this._els) return;
    const s = this._state;
    this._els.title.textContent = s.item?.title || 'Media Player';
    this._els.pill.textContent = s.isLive
      ? 'LIVE'
      : `${String(s.status || 'idle').toUpperCase()} · ${s.playMethod || 'DirectStream'}`;
    this._els.pill.className = s.isLive ? 'pill live' : 'pill';
    this._els.btnPlay.textContent = s.status === 'playing' ? 'Pause' : 'Play';
    this._els.selRate.value = String(s.playbackRate || 1);
    this._els.btnSkip.style.display = s.activeSkipSegment ? 'inline-block' : 'none';
    if (s.activeSkipSegment) {
      this._els.btnSkip.textContent = `Skip ${s.activeSkipSegment.label || 'Segment'}`;
    }
  }

  updateTrackSelectors() {
    if (!this._els) return;
    const audioList = this._state.audioTracks || ['en-US'];
    const subList = this._state.subtitleTracks || ['off', 'en-US'];
    syncSelectOptions(this._els.selAudio, audioList, this._state.audioTrack || audioList[0], 'Audio');
    syncSelectOptions(this._els.selSub, subList, this._state.subtitleTrack || 'off', 'CC');
  }

  updateBanners() {
    if (!this._els) return;
    const s = this._state;
    this._els.adBanner.style.display = s.activeAdBreak ? 'flex' : 'none';
    if (s.activeAdBreak) {
      this._els.adBanner.textContent = `Ad Break (${s.activeAdBreak.remainingSec || 15}s) — Seek locked`;
    }

    const showUpNext = Boolean(s.upNextItem && s.upNextCountdownSec > 0);
    this._els.upNextBanner.style.display = showUpNext ? 'flex' : 'none';
    if (showUpNext) {
      this._els.upNextText.textContent = `Up Next: ${s.upNextItem.title} in ${s.upNextCountdownSec}s`;
    }

    this._els.errBanner.style.display = this._errorMessage ? 'flex' : 'none';
    if (this._errorMessage) {
      this._els.errBanner.textContent = `Playback Error: ${this._errorMessage}`;
    }
  }

  updateQos() {
    if (!this._els) return;
    const q = this._qos || this._driver?.getQos?.();
    if (!this._showQos || !q) {
      this._els.qosBar.textContent = '';
      return;
    }
    const stats = this._driver?.getActiveAdapter?.()?.getStats?.();
    const bw = stats?.estimatedBandwidth ? ` · estBw=${Math.round(stats.estimatedBandwidth / 1000)}kbps` : '';
    this._els.qosBar.textContent = `QoS: engine=${q.activeEngine} · playMethod=${this._state.playMethod || 'DirectStream'} · rebuffers=${q.rebufferCount} · gapJumps=${q.gapJumpCount}${bw}`;
  }

  updateView() {
    this.ensureDom();
    if (!this._els) return;
    this.updateStatusAndButtons();
    this.updateTimeline();
    this.updateTrackSelectors();
    this.updateCaption();
    this.updateBanners();
    this.updateQos();
  }
}
