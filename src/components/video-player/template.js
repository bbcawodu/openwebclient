import { PLAYER_STYLES } from './styles.js';

export function formatTimecode(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function renderPlayerMarkup() {
  return `
    <style>${PLAYER_STYLES}</style>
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
}

export function queryPlayerElements(root) {
  return {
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
}
