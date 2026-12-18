import { PLAYER_STYLES } from './styles.ts';

/** Queried shadow DOM element handles backing `SbcVideoPlayer` integrated HUD controls and overlays. */
export interface PlayerElements {
  stage: HTMLElement;
  viewport: HTMLElement;
  title: HTMLElement;
  pill: HTMLElement;
  video: HTMLVideoElement;
  btnToggleUrl: HTMLButtonElement | null;
  btnToggleQos: HTMLButtonElement | null;
  networkUrlForm: HTMLFormElement | null;
  networkUrlInput: HTMLInputElement | null;
  ratingOverlay: HTMLElement | null;
  subtitleStatus: HTMLElement | null;
  actionToast: HTMLElement | null;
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
  const num = Number(seconds);
  const safe = Number.isFinite(num) ? Math.max(0, Math.floor(num)) : 0;

  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function renderPlayerMarkup(): string {
  return `<style>${PLAYER_STYLES}</style>
<div class="stage" tabindex="-1" data-hud-hidden="false" data-fullscreen="false" data-url-open="false" data-qos-open="false">
  <div class="viewport">
    <video id="video" playsinline></video>
    <div id="rating-overlay" class="rating-bug" role="status"></div>
    <div id="subtitle-status" class="subtitle-status" role="status" aria-live="polite"></div>
    <div id="action-toast" class="action-toast" aria-live="polite"></div>
    <div id="caption" class="caption-overlay" aria-live="polite"></div>
    <div id="scrub-preview" class="scrub-preview"><img id="scrub-thumb" alt="Seek preview thumbnail"/><span id="scrub-label"></span></div>
    <div id="ad-banner" class="banner" role="status"></div>
    <div id="upnext-banner" class="banner" role="region" aria-label="Up Next"><span id="upnext-text"></span><button type="button" class="text-pill" data-cmd="play-next">Play Next</button></div>
    <div id="err-banner" class="banner error" role="alert"></div>
    <button id="btn-skip" type="button" data-cmd="skip" style="display:none">Skip</button>
    <div id="qos-bar" class="qos" aria-label="Playback diagnostics"></div>
    <div class="hud-top">
      <div class="hud-title-group">
        <strong id="title">Media Player</strong>
        <span id="status-pill" class="pill">IDLE</span>
      </div>
      <div class="hud-top-actions">
        <button id="btn-toggle-url" type="button" class="icon-btn" aria-label="Open stream URL" title="Open stream URL">Open URL</button>
        <button id="btn-toggle-qos" type="button" class="icon-btn" aria-label="Toggle playback stats (I)" title="Playback Stats (I)">Stats</button>
      </div>
    </div>
    <form id="network-url-form" class="url-bar">
      <input id="network-url-input" type="text" placeholder="Paste HLS (.m3u8), DASH (.mpd), MP4, or gateway URL..." aria-label="Network stream URL"/>
      <button id="btn-load-url" type="submit" class="text-pill">Open URL</button>
    </form>
    <div class="hud-bottom">
      <div class="scrubber-row">
        <input id="scrubber" type="range" min="0" max="100" step="0.5" value="0" aria-label="Seek timeline"/>
      </div>
      <div class="controls">
        <div class="controls-left">
          <button id="btn-play" type="button" class="icon-btn primary" data-cmd="toggle-play" data-playing="false" aria-label="Play (Space / K)" title="Play / Pause (Space / K)">Play</button>
          <button type="button" class="icon-btn" data-cmd="seek-back" aria-label="Rewind 10 seconds (Left / J)" title="Rewind 10s (← / J)">-10s</button>
          <button type="button" class="icon-btn" data-cmd="seek-forward" aria-label="Forward 10 seconds (Right / L)" title="Forward 10s (→ / L)">+10s</button>
          <button id="btn-jump-live" type="button" class="text-pill" data-cmd="jump-live" style="display:none">Jump to Live</button>
          <span class="vol-wrap">
            <button id="btn-mute" type="button" class="icon-btn" data-muted="false" aria-label="Mute (M)" title="Mute / Unmute (M)">Mute</button>
            <input id="vol-slider" type="range" min="0" max="1" step="0.05" value="1" aria-label="Volume"/>
          </span>
          <span class="time-readout"><span id="time-current">00:00</span><span class="time-sep">/</span><span id="time-duration">00:00</span></span>
        </div>
        <div class="controls-right">
          <select id="sel-rate" aria-label="Playback speed" title="Playback Speed"><option value="0.5">0.5x</option><option value="0.75">0.75x</option><option value="1" selected>1x</option><option value="1.25">1.25x</option><option value="1.5">1.5x</option><option value="2">2x</option></select>
          <select id="sel-audio" aria-label="Audio track" title="Audio Track"></select>
          <select id="sel-sub" aria-label="Subtitle track (C)" title="Subtitles / Captions (C)" data-cc-active="false"></select>
          <button type="button" class="icon-btn" data-cmd="download" aria-label="Download offline" title="Download">Download</button>
          <button id="btn-pip" type="button" class="icon-btn" aria-label="Picture in Picture" title="Picture-in-Picture">PiP</button>
          <button id="btn-fs" type="button" class="icon-btn" data-fullscreen="false" aria-label="Enter Fullscreen (F)" title="Fullscreen (F)">Fullscreen</button>
        </div>
      </div>
    </div>
  </div>
</div>`;
}

export function queryPlayerElements(root: ShadowRoot): PlayerElements {
  return {
    stage: root.querySelector('.stage') as HTMLElement,
    viewport: (root.querySelector('.viewport') ?? root.querySelector('.stage')) as HTMLElement,
    title: root.querySelector('#title') as HTMLElement,
    pill: root.querySelector('#status-pill') as HTMLElement,
    video: root.querySelector('#video') as HTMLVideoElement,
    btnToggleUrl: root.querySelector('#btn-toggle-url') as HTMLButtonElement | null,
    btnToggleQos: root.querySelector('#btn-toggle-qos') as HTMLButtonElement | null,
    networkUrlForm: root.querySelector('#network-url-form') as HTMLFormElement | null,
    networkUrlInput: root.querySelector('#network-url-input') as HTMLInputElement | null,
    ratingOverlay: root.querySelector('#rating-overlay') as HTMLElement | null,
    subtitleStatus: root.querySelector('#subtitle-status') as HTMLElement | null,
    actionToast: root.querySelector('#action-toast') as HTMLElement | null,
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
