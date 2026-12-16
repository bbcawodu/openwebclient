import { PLAYER_STYLES } from './styles.ts';

/** Queried shadow DOM element handles backing `SbcVideoPlayer` controls and overlays. */
export interface PlayerElements {
  stage: HTMLElement;
  title: HTMLElement;
  pill: HTMLElement;
  video: HTMLVideoElement;
  embedFrame: HTMLIFrameElement | null;
  networkUrlForm: HTMLFormElement | null;
  networkUrlInput: HTMLInputElement | null;
  ratingOverlay: HTMLElement | null;
  caption: HTMLElement;
  scrubPreview: HTMLElement;
  scrubThumb: HTMLImageElement | null;
  scrubLabel: HTMLElement | null;
  timeCurrent: HTMLElement;
  scrubber: HTMLInputElement;
  timeDuration: HTMLElement;
  btnPlay: HTMLButtonElement;
  btnJumpLive: HTMLButtonElement | null;
  btnMute: HTMLButtonElement;
  volSlider: HTMLInputElement;
  selRate: HTMLSelectElement;
  selAudio: HTMLSelectElement;
  selSub: HTMLSelectElement;
  btnSkip: HTMLButtonElement;
  btnPip: HTMLButtonElement;
  btnFs: HTMLButtonElement;
  adBanner: HTMLElement;
  upNextBanner: HTMLElement;
  upNextText: HTMLElement;
  errBanner: HTMLElement;
  qosBar: HTMLElement;
}

export function formatTimecode(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function renderPlayerMarkup(): string {
  return `
    <style>${PLAYER_STYLES}</style>
    <div class="stage" tabindex="0">
      <div class="topbar">
        <strong id="title">Media Player</strong>
        <span id="status-pill" class="pill">IDLE</span>
      </div>
      <form id="network-url-form" class="url-bar">
        <input id="network-url-input" type="text" placeholder="Paste YouTube, HLS/DASH, MP4, or VLC stream URL (rtsp/rtmp/srt/smb)..." aria-label="Network stream URL" />
        <button id="btn-load-url" type="submit">Open URL</button>
      </form>
      <div class="viewport">
        <video id="video" playsinline></video>
        <iframe id="embed-frame" class="embed-frame" title="Embedded media player" allowfullscreen allow="autoplay; encrypted-media; picture-in-picture"></iframe>
        <div id="rating-overlay" class="rating-bug" role="status"></div>
        <div id="caption" class="caption-overlay"></div>
        <div id="scrub-preview" class="scrub-preview">
          <img id="scrub-thumb" alt="Seek preview thumbnail" />
          <span id="scrub-label"></span>
        </div>
      </div>
      <div class="scrubber-row">
        <span id="time-current">00:00</span>
        <input id="scrubber" type="range" min="0" max="100" step="0.5" value="0" aria-label="Seek timeline" />
        <span id="time-duration">00:00</span>
      </div>
      <div class="controls">
        <button id="btn-play" type="button" class="primary" data-cmd="toggle-play">Play</button>
        <button id="btn-jump-live" type="button" data-cmd="jump-live" style="display:none;">Jump to Live</button>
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

export function queryPlayerElements(root: ShadowRoot): PlayerElements {
  return {
    stage: root.querySelector('.stage') as HTMLElement,
    title: root.querySelector('#title') as HTMLElement,
    pill: root.querySelector('#status-pill') as HTMLElement,
    video: root.querySelector('#video') as HTMLVideoElement,
    embedFrame: root.querySelector('#embed-frame') as HTMLIFrameElement | null,
    networkUrlForm: root.querySelector('#network-url-form') as HTMLFormElement | null,
    networkUrlInput: root.querySelector('#network-url-input') as HTMLInputElement | null,
    ratingOverlay: root.querySelector('#rating-overlay') as HTMLElement | null,
    caption: root.querySelector('#caption') as HTMLElement,
    scrubPreview: root.querySelector('#scrub-preview') as HTMLElement,
    scrubThumb: root.querySelector('#scrub-thumb') as HTMLImageElement | null,
    scrubLabel: root.querySelector('#scrub-label') as HTMLElement | null,
    timeCurrent: root.querySelector('#time-current') as HTMLElement,
    scrubber: root.querySelector('#scrubber') as HTMLInputElement,
    timeDuration: root.querySelector('#time-duration') as HTMLElement,
    btnPlay: root.querySelector('#btn-play') as HTMLButtonElement,
    btnJumpLive: root.querySelector('#btn-jump-live') as HTMLButtonElement | null,
    btnMute: root.querySelector('#btn-mute') as HTMLButtonElement,
    volSlider: root.querySelector('#vol-slider') as HTMLInputElement,
    selRate: root.querySelector('#sel-rate') as HTMLSelectElement,
    selAudio: root.querySelector('#sel-audio') as HTMLSelectElement,
    selSub: root.querySelector('#sel-sub') as HTMLSelectElement,
    btnSkip: root.querySelector('#btn-skip') as HTMLButtonElement,
    btnPip: root.querySelector('#btn-pip') as HTMLButtonElement,
    btnFs: root.querySelector('#btn-fs') as HTMLButtonElement,
    adBanner: root.querySelector('#ad-banner') as HTMLElement,
    upNextBanner: root.querySelector('#upnext-banner') as HTMLElement,
    upNextText: root.querySelector('#upnext-text') as HTMLElement,
    errBanner: root.querySelector('#err-banner') as HTMLElement,
    qosBar: root.querySelector('#qos-bar') as HTMLElement,
  };
}
