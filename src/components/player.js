import { parseBif } from '../media/bifParser.js';
import {
  formatSubtitleStyleCss,
  getActiveCues,
  parseSubtitles,
} from '../media/subtitleParser.js';
import { createVideoElementDriver } from '../media/videoElementDriver.js';

const BaseElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

export function formatTimecode(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

/**
 * Production-grade, framework-agnostic `<sbc-video-player>` Web Component.
 * Keeps its HTML5 `<video>` element persistent across all state/time updates,
 * drives adaptive DASH/HLS/DRM via Google Shaka Player (`createVideoElementDriver`),
 * and wires interactive scrubbing, BIF trickplay previews, live WebVTT/SRT/ASS
 * caption rendering, volume/mute, speed, audio/CC tracks, PiP, Fullscreen, and QoS HUD.
 */
export class SbcVideoPlayer extends BaseElement {
  constructor() {
    super();
    this._mounted = false;
    this._els = null;
    this._driver = null;
    this._state = {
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
    this._cues = [];
    this._bif = null;
    this._manualCaption = '';
    this._qos = null;
    this._errorMessage = '';
    this._showQos = true;
    this._loadedStreamUrl = null;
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

  /**
   * Loads real adaptive (DASH/HLS via Shaka) or DirectPlay media into the persistent
   * `<video>` element, optionally attaching WebVTT/SRT/ASS cues and binary BIF trickplay.
   */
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
    this._loadedStreamUrl = streamUrl;

    if (subtitlesText) {
      this._cues = parseSubtitles(subtitlesText);
    } else if (subtitlesUrl && typeof fetch === 'function') {
      try {
        const res = await fetch(subtitlesUrl);
        if (res.ok) this._cues = parseSubtitles(await res.text());
      } catch {
        this._cues = [];
      }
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
      // Populate live audio languages from Shaka if available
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
    if (this._mounted || !this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });

    root.innerHTML = `
      <style>
        .stage {
          background: #020617; border: 1px solid #334155; border-radius: 10px;
          padding: 1rem; color: #f8fafc; font-family: system-ui, sans-serif;
        }
        .topbar { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 0.7rem; }
        .pill {
          font-size: 0.74rem; font-weight: 700; padding: 0.2rem 0.55rem; border-radius: 999px;
          background: #1e293b; color: #fff;
        }
        .pill.live { background: #dc2626; }
        .viewport {
          position: relative; background: #000; border-radius: 8px; min-height: 220px;
          display: flex; align-items: center; justify-content: center; overflow: hidden;
          margin-bottom: 0.65rem;
        }
        video { width: 100%; max-height: 420px; display: block; background: #000; }
        .caption-overlay {
          position: absolute; bottom: 14px; left: 50%; transform: translateX(-50%);
          max-width: 88%; padding: 0.25rem 0.65rem; border-radius: 4px;
          text-align: center; pointer-events: none; white-space: pre-line; display: none;
        }
        .scrub-preview {
          position: absolute; bottom: 52px; right: 12px;
          background: rgba(15, 23, 42, 0.92); border: 1px solid #38bdf8;
          color: #e2e8f0; padding: 0.25rem 0.55rem; border-radius: 5px;
          font: 600 0.74rem ui-monospace, monospace; display: none;
        }
        .scrubber-row {
          display: grid; grid-template-columns: auto 1fr auto; gap: 0.65rem;
          align-items: center; margin-bottom: 0.65rem; font: 600 0.78rem ui-monospace, monospace;
          color: #94a3b8;
        }
        input[type="range"] { width: 100%; accent-color: #38bdf8; cursor: pointer; }
        .controls { display: flex; gap: 0.45rem; flex-wrap: wrap; align-items: center; }
        button, select {
          padding: 0.4rem 0.7rem; border-radius: 6px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600; font-size: 0.82rem;
        }
        button:focus-visible, button:hover, select:focus-visible { border-color: #38bdf8; outline: none; }
        button.primary { background: #2563eb; border-color: #3b82f6; }
        .vol-wrap { display: inline-flex; align-items: center; gap: 0.35rem; }
        .vol-wrap input { width: 72px; }
        .banner {
          margin-top: 0.65rem; padding: 0.55rem 0.75rem; border-radius: 6px;
          background: #1e3a8a; color: #dbeafe; font-size: 0.84rem;
          display: none; justify-content: space-between; align-items: center; gap: 0.5rem;
        }
        .banner.error { background: #7f1d1d; color: #fee2e2; }
        .qos { font: 500 0.74rem ui-monospace, monospace; color: #94a3b8; margin-top: 0.55rem; }
      </style>
      <div class="stage" tabindex="0">
        <div class="topbar">
          <strong id="title">Media Player</strong>
          <span id="status-pill" class="pill">IDLE</span>
        </div>
        <div class="viewport">
          <video id="video" playsinline></video>
          <div id="caption" class="caption-overlay"></div>
          <div id="scrub-preview" class="scrub-preview"></div>
        </div>
        <div class="scrubber-row">
          <span id="time-current">00:00</span>
          <input id="scrubber" type="range" min="0" max="100" step="0.5" value="0" aria-label="Seek timeline" />
          <span id="time-duration">00:00</span>
        </div>
        <div class="controls">
          <button id="btn-play" type="button" class="primary" data-cmd="toggle-play">Play</button>
          <button type="button" data-cmd="seek-back">-10s</button>
          <button type="button" data-cmd="seek-forward">+10s</button>
          <span class="vol-wrap">
            <button id="btn-mute" type="button">Mute</button>
            <input id="vol-slider" type="range" min="0" max="1" step="0.05" value="1" aria-label="Volume" />
          </span>
          <select id="sel-rate" aria-label="Playback speed">
            <option value="0.5">0.5x</option>
            <option value="0.75">0.75x</option>
            <option value="1" selected>1x</option>
            <option value="1.25">1.25x</option>
            <option value="1.5">1.5x</option>
            <option value="2">2x</option>
          </select>
          <select id="sel-audio" aria-label="Audio track"></select>
          <select id="sel-sub" aria-label="Subtitle track"></select>
          <button id="btn-skip" type="button" data-cmd="skip" style="display:none;">Skip</button>
          <button id="btn-pip" type="button">PiP</button>
          <button id="btn-fs" type="button">Fullscreen</button>
          <button type="button" data-cmd="download">Download</button>
        </div>
        <div id="ad-banner" class="banner"></div>
        <div id="upnext-banner" class="banner">
          <span id="upnext-text"></span>
          <button type="button" data-cmd="play-next">Play Next</button>
        </div>
        <div id="err-banner" class="banner error"></div>
        <div id="qos-bar" class="qos"></div>
      </div>
    `;

    this._els = {
      stage: root.querySelector('.stage'),
      title: root.querySelector('#title'),
      pill: root.querySelector('#status-pill'),
      video: root.querySelector('#video'),
      caption: root.querySelector('#caption'),
      scrubPreview: root.querySelector('#scrub-preview'),
      timeCurrent: root.querySelector('#time-current'),
      scrubber: root.querySelector('#scrubber'),
      timeDuration: root.querySelector('#time-duration'),
      btnPlay: root.querySelector('#btn-play'),
      btnMute: root.querySelector('#btn-mute'),
      volSlider: root.querySelector('#vol-slider'),
      selRate: root.querySelector('#sel-rate'),
      selAudio: root.querySelector('#sel-audio'),
      selSub: root.querySelector('#sel-sub'),
      btnSkip: root.querySelector('#btn-skip'),
      btnPip: root.querySelector('#btn-pip'),
      btnFs: root.querySelector('#btn-fs'),
      adBanner: root.querySelector('#ad-banner'),
      upNextBanner: root.querySelector('#upnext-banner'),
      upNextText: root.querySelector('#upnext-text'),
      errBanner: root.querySelector('#err-banner'),
      qosBar: root.querySelector('#qos-bar'),
    };

    this.bindEvents();
    this._mounted = true;
  }

  emitPlayerAction(command, extra = {}) {
    this.dispatchEvent(
      new CustomEvent('sbc-player-action', {
        bubbles: true,
        composed: true,
        detail: { command, ...extra },
      }),
    );
  }

  bindEvents() {
    const els = this._els;
    if (!els) return;

    const video = els.video;

    // Persistent <video> native events -> patch scrubber, captions & QoS without rebuilding DOM
    video.addEventListener('timeupdate', () => {
      const pos = video.currentTime || 0;
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : this._state.durationSec;
      this._state = { ...this._state, positionSec: pos, durationSec: dur };
      this.updateTimeline();
      this.updateCaption();
      this.dispatchEvent(
        new CustomEvent('sbc-player-timeupdate', {
          bubbles: true,
          composed: true,
          detail: { positionSec: pos, durationSec: dur },
        }),
      );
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

    // Transport buttons
    els.stage.querySelectorAll('button[data-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cmd = btn.getAttribute('data-cmd');
        if (cmd === 'toggle-play') {
          if (video.src || this._driver) {
            if (video.paused) video.play?.().catch(() => {});
            else video.pause?.();
          }
        } else if (cmd === 'seek-back') {
          const next = Math.max(0, (video.currentTime || this._state.positionSec) - 10);
          video.currentTime = next;
        } else if (cmd === 'seek-forward') {
          const next = (video.currentTime || this._state.positionSec) + 10;
          video.currentTime = next;
        }
        this.emitPlayerAction(cmd);
      });
    });

    // Interactive scrubber + BIF trickplay preview
    els.scrubber.addEventListener('input', () => {
      const targetSec = Number(els.scrubber.value) || 0;
      if (this._state.status === 'ad-break') return;
      video.currentTime = targetSec;
      this._state = { ...this._state, positionSec: targetSec };
      this.updateTimeline();
      this.updateCaption();
      if (this._bif) {
        const frame = this._bif.getFrameAt(targetSec);
        if (frame) {
          els.scrubPreview.style.display = 'block';
          els.scrubPreview.textContent = `Trickplay Frame #${frame.index} @ ${formatTimecode(frame.timestampSec)} (${frame.length}B)`;
        }
      }
      this.emitPlayerAction('seek', { positionSec: targetSec });
    });

    els.scrubber.addEventListener('change', () => {
      els.scrubPreview.style.display = 'none';
    });

    // Volume & Mute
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

    // Playback rate
    els.selRate.addEventListener('change', () => {
      const rate = Number(els.selRate.value) || 1;
      video.playbackRate = rate;
      this._driver?.setRate(rate);
      this._state = { ...this._state, playbackRate: rate };
      this.emitPlayerAction('set-rate', { rate });
    });

    // Audio & Subtitle selectors
    els.selAudio.addEventListener('change', () => {
      const lang = els.selAudio.value;
      this._driver?.selectAudioTrack(lang);
      this._state = { ...this._state, audioTrack: lang };
      this.emitPlayerAction('set-audio', { audioTrack: lang });
    });
    els.selSub.addEventListener('change', () => {
      const lang = els.selSub.value;
      this._driver?.selectTextTrack(lang);
      this._state = { ...this._state, subtitleTrack: lang };
      this.updateCaption();
      this.emitPlayerAction('set-subtitle', { subtitleTrack: lang });
    });

    // PiP & Fullscreen
    els.btnPip.addEventListener('click', () => {
      this._driver?.requestPictureInPicture().catch(() => {});
    });
    els.btnFs.addEventListener('click', () => {
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      } else {
        els.stage.requestFullscreen?.().catch(() => {});
      }
    });

    // Player keyboard shortcuts
    els.stage.addEventListener('keydown', (e) => {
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
    const captionEl = this._els.caption;
    let text = this._manualCaption;
    if (!text && this._state.subtitleTrack && this._state.subtitleTrack !== 'off' && this._cues.length > 0) {
      const active = getActiveCues(this._cues, this._state.positionSec || 0);
      text = active.map((c) => c.text).join('\n');
    }

    if (text) {
      const css = formatSubtitleStyleCss(this._state.subtitleStyle);
      captionEl.style.display = 'block';
      captionEl.style.fontSize = css.fontSize;
      captionEl.style.backgroundColor = css.backgroundColor;
      captionEl.style.textShadow = css.textShadow;
      captionEl.style.color = css.color;
      captionEl.textContent = text;
    } else {
      captionEl.style.display = 'none';
      captionEl.textContent = '';
    }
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

    if (s.activeSkipSegment) {
      this._els.btnSkip.style.display = 'inline-block';
      this._els.btnSkip.textContent = `Skip ${s.activeSkipSegment.label || 'Segment'}`;
    } else {
      this._els.btnSkip.style.display = 'none';
    }
  }

  updateTrackSelectors() {
    if (!this._els) return;
    const audioList = this._state.audioTracks || ['en-US'];
    const subList = this._state.subtitleTracks || ['off', 'en-US'];

    const syncOptions = (selectEl, list, selected, prefix) => {
      const sig = list.join('|');
      if (selectEl.getAttribute('data-sig') !== sig) {
        selectEl.setAttribute('data-sig', sig);
        selectEl.innerHTML = '';
        for (const optVal of list) {
          const opt = document.createElement('option');
          opt.value = optVal;
          opt.textContent = `${prefix}: ${optVal}`;
          selectEl.appendChild(opt);
        }
      }
      selectEl.value = selected;
    };

    syncOptions(this._els.selAudio, audioList, this._state.audioTrack || audioList[0], 'Audio');
    syncOptions(this._els.selSub, subList, this._state.subtitleTrack || 'off', 'CC');
  }

  updateBanners() {
    if (!this._els) return;
    const s = this._state;

    if (s.activeAdBreak) {
      this._els.adBanner.style.display = 'flex';
      this._els.adBanner.textContent = `Ad Break (${s.activeAdBreak.remainingSec || 15}s) — Seek locked`;
    } else {
      this._els.adBanner.style.display = 'none';
    }

    if (s.upNextItem && s.upNextCountdownSec > 0) {
      this._els.upNextBanner.style.display = 'flex';
      this._els.upNextText.textContent = `Up Next: ${s.upNextItem.title} in ${s.upNextCountdownSec}s`;
    } else {
      this._els.upNextBanner.style.display = 'none';
    }

    if (this._errorMessage) {
      this._els.errBanner.style.display = 'flex';
      this._els.errBanner.textContent = `Playback Error: ${this._errorMessage}`;
    } else {
      this._els.errBanner.style.display = 'none';
    }
  }

  updateQos() {
    if (!this._els) return;
    const q = this._qos || this._driver?.getQos?.();
    if (this._showQos && q) {
      const shakaStats = this._driver?.getActiveAdapter?.()?.getStats?.();
      const bwKbps = shakaStats?.estimatedBandwidth
        ? ` · estBw=${Math.round(shakaStats.estimatedBandwidth / 1000)}kbps`
        : '';
      this._els.qosBar.textContent = `QoS: engine=${q.activeEngine} · playMethod=${this._state.playMethod || 'DirectStream'} · rebuffers=${q.rebufferCount} · gapJumps=${q.gapJumpCount}${bwKbps}`;
    } else {
      this._els.qosBar.textContent = '';
    }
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
