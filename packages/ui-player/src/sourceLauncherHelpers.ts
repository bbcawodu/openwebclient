import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SOURCE_LAUNCHER_STYLES } from './sourceLauncherStyles.ts';

/** Queued local video or audio file held as a revocable `blob:` URL inside `SbcSourceLauncher`. */
export interface LocalMediaEntry {
  id: string;
  name: string;
  sizeBytes: number;
  objectUrl: string;
  mimeType: string;
  subtitleName?: string;
  subtitleText?: string;
}

/** Built-in CORS-open direct stream preset for instant native player verification. */
export interface SourceLauncherPreset {
  id: string;
  label: string;
  format: 'hls' | 'dash' | 'direct';
  streamUrl: string;
}

/** Verified public-domain / CC-BY streams that play natively in `<video>` + Shaka with full controls. */
export const SAMPLE_SOURCE_PRESETS: ReadonlyArray<SourceLauncherPreset> = Object.freeze([
  {
    id: 'hls-bbb',
    label: 'HLS · Big Buck Bunny (.m3u8)',
    format: 'hls',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  },
  {
    id: 'dash-sintel',
    label: 'DASH · Sintel (.mpd)',
    format: 'dash',
    streamUrl: 'https://storage.googleapis.com/shaka-demo-assets/sintel/dash.mpd',
  },
  {
    id: 'mp4-superman',
    label: 'MP4 · 1941 Superman',
    format: 'direct',
    streamUrl: 'https://archive.org/download/superman_1941/superman_1941_512kb.mp4',
  },
  {
    id: 'mp4-joelouis',
    label: 'MP4 · The Joe Louis Story',
    format: 'direct',
    streamUrl: 'https://archive.org/download/TheJoeLouisStory/The_Joe_Louis_Story_512kb.mp4',
  },
]);

export const STREAM_GATEWAY_KEY = 'openclient.streamGatewayUrl';

export function isSubtitleFileName(name: string): boolean {
  return /\.(?:vtt|srt|ass|ssa)$/i.test(name);
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function readStoredGatewayUrl(): string {
  try {
    return typeof localStorage !== 'undefined'
      ? localStorage.getItem(STREAM_GATEWAY_KEY)?.trim() || ''
      : '';
  } catch {
    return '';
  }
}

export function writeStoredGatewayUrl(url: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const trimmed = url.trim();
    if (trimmed) localStorage.setItem(STREAM_GATEWAY_KEY, trimmed);
    else localStorage.removeItem(STREAM_GATEWAY_KEY);
  } catch {
    // Ignore storage write errors in restricted browsing modes
  }
}

export function renderLocalPlaylistHtml(queue: ReadonlyArray<LocalMediaEntry>, activeIndex: number): string {
  return queue
    .map(
      (entry, idx) => `
        <div class="track${idx === activeIndex ? ' active' : ''}">
          <button type="button" class="track-btn" data-track-idx="${idx}">${idx === activeIndex ? '▶ ' : ''}${escapeHtml(entry.name)}</button>
          <span class="track-meta">${escapeHtml(formatFileSize(entry.sizeBytes))}</span>
        </div>
      `,
    )
    .join('');
}

/** Callbacks wired by `bindSourceLauncherEvents` inside `SbcSourceLauncher`. */
export interface SourceLauncherEventCallbacks {
  onAddFiles: (files: FileList | null | undefined) => void;
  onGatewayChange: (url: string) => void;
  onPlayNetwork: (url: string, format: string, subtitlesUrl: string) => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onClearQueue: () => void;
}

export function bindSourceLauncherEvents(root: ShadowRoot, cb: SourceLauncherEventCallbacks): void {
  const fileInput = root.querySelector('#file-input') as HTMLInputElement | null;
  const dropzone = root.querySelector('#dropzone') as HTMLElement | null;
  const form = root.querySelector('#source-url-form') as HTMLFormElement | null;

  const urlInput = root.querySelector('#source-url-input') as HTMLInputElement | null;
  const formatSel = root.querySelector('#source-format') as HTMLSelectElement | null;
  const subInput = root.querySelector('#source-sub-input') as HTMLInputElement | null;
  const gwInput = root.querySelector('#gateway-url-input') as HTMLInputElement | null;

  const triggerPick = () => fileInput?.click();
  root.querySelector('#btn-pick-files')?.addEventListener('click', triggerPick);
  dropzone?.addEventListener('click', triggerPick);
  dropzone?.addEventListener('keydown', (e: Event) => {
    const k = (e as KeyboardEvent).key;
    if (k === 'Enter' || k === ' ') { e.preventDefault(); triggerPick(); }
  });

  dropzone?.addEventListener('dragover', (e: Event) => { e.preventDefault(); dropzone.classList.add('drag-over'); });
  dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
  dropzone?.addEventListener('drop', (e: Event) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    cb.onAddFiles((e as DragEvent).dataTransfer?.files);
  });

  fileInput?.addEventListener('change', () => {
    cb.onAddFiles(fileInput.files);
    fileInput.value = '';
  });

  gwInput?.addEventListener('change', () => cb.onGatewayChange(gwInput.value.trim()));
  form?.addEventListener('submit', (e: Event) => {
    e.preventDefault();
    if (gwInput) cb.onGatewayChange(gwInput.value.trim());
    cb.onPlayNetwork(urlInput?.value ?? '', formatSel?.value ?? 'auto', subInput?.value ?? '');
  });

  root.querySelector('#btn-prev-track')?.addEventListener('click', cb.onPrevTrack);
  root.querySelector('#btn-next-track')?.addEventListener('click', cb.onNextTrack);
  root.querySelector('#btn-clear-queue')?.addEventListener('click', cb.onClearQueue);

  root.querySelectorAll('button[data-preset-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = SAMPLE_SOURCE_PRESETS.find((p) => p.id === btn.getAttribute('data-preset-id'));
      if (!preset) return;
      if (urlInput) urlInput.value = preset.streamUrl;
      if (formatSel) formatSel.value = preset.format;
      cb.onPlayNetwork(preset.streamUrl, preset.format, '');
    });
  });
}

export function renderSourceLauncherMarkup(gatewayUrl: string): string {
  const presetHtml = SAMPLE_SOURCE_PRESETS.map(
    (p) =>
      `<button type="button" class="preset-btn" data-preset-id="${escapeHtml(p.id)}">${escapeHtml(p.label)}</button>`,
  ).join('');

  return `
    <style>${SOURCE_LAUNCHER_STYLES}</style>
    <div class="launcher-grid">
      <section class="card" aria-label="Local Machine Media">
        <h2>Play Local Files (Universal Media Mode)</h2>
        <p>Drop or select local video, audio, and <code>.vtt</code>/<code>.srt</code> subtitle files directly from your machine. Nothing is uploaded — playback stays 100% local in your browser.</p>
        <div id="dropzone" class="dropzone" role="button" tabindex="0" aria-label="Choose or drop local video, audio, or subtitle files">
          <span class="drop-title">📂 Drop video / audio / subtitle files here</span>
          <span class="drop-sub">or click to browse (.mp4, .webm, .mkv, .mov, .mp3, .flac, .vtt, .srt)</span>
        </div>
        <input id="file-input" class="file-input" type="file" multiple accept="video/*,audio/*,.mkv,.mp4,.webm,.mov,.vtt,.srt,.ass,.ssa" />
        <div class="row">
          <button id="btn-pick-files" type="button" class="primary">Open Local Files...</button>
          <button id="btn-prev-track" type="button">⏮ Prev</button>
          <button id="btn-next-track" type="button">Next ⏭</button>
          <button id="btn-clear-queue" type="button">Clear Queue</button>
        </div>
        <div id="playlist" class="playlist" aria-label="Local media playlist"></div>
      </section>

      <section class="card" aria-label="Network Stream Source">
        <h2>Open Network Stream (Zero Iframe)</h2>
        <p>Every stream plays natively inside OpenClient&rsquo;s <code>&lt;video&gt;</code> + Shaka Player so all transport controls, subtitles, speed, and QoS HUD stay active.</p>
        <form id="source-url-form" class="field">
          <label for="source-url-input">Stream URL</label>
          <input id="source-url-input" type="text" placeholder="https://.../master.m3u8, .mpd, .mp4, Jellyfin URL, or gateway URL" />
          <div class="row">
            <select id="source-format" aria-label="Stream format" style="flex: 1; min-width: 130px;">
              <option value="auto" selected>Format: Auto-detect</option>
              <option value="hls">HLS (.m3u8)</option>
              <option value="dash">DASH (.mpd)</option>
              <option value="direct">Direct (MP4 / WebM)</option>
            </select>
            <button id="btn-play-url" type="submit" class="primary">Play in OpenClient</button>
          </div>
          <label for="source-sub-input">Optional Subtitle URL (.vtt / .srt)</label>
          <input id="source-sub-input" type="text" placeholder="https://.../captions.vtt (optional)" />
          <label for="gateway-url-input">Stream Gateway URL (for YouTube / RTSP / RTMP / SRT)</label>
          <input id="gateway-url-input" type="text" value="${escapeHtml(gatewayUrl)}" placeholder="http://localhost:8097/stream?url={url} (optional local proxy)" />
        </form>
        <div class="row" aria-label="Verified direct stream presets">${presetHtml}</div>
      </section>
    </div>

    <div id="source-status" class="status-line">Ready — drop a local video from your machine or paste a direct stream URL to play with full OpenClient controls.</div>
    <sbc-video-player id="source-player"></sbc-video-player>
  `;
}
