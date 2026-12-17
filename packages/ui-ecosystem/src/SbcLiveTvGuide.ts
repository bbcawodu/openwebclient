import { parseM3uPlaylist } from '@openwebclient/media-core/network/index';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { LIVE_TV_GUIDE_STYLES } from './liveTvGuideStyles.ts';

/** Live TV channel descriptor displayed as a row header in `SbcLiveTvGuide`. */
export interface LiveChannelLike {
  id: string;
  title: string;
  streamUrl?: string;
  group?: string;
}

/** Scheduled EPG program entry linked to a live channel by `channelId`. */
export interface LiveProgramLike {
  id: string;
  channelId: string;
  title: string;
}

/** Active or scheduled DVR recording timer displayed in the live TV guide. */
export interface LiveTimerLike {
  id: string;
  name?: string;
  status?: string;
}

const PUBLIC_IPTV_PLAYLISTS: ReadonlyArray<{ label: string; url: string }> = Object.freeze([
  { label: 'iptv-org · Animation', url: 'https://iptv-org.github.io/iptv/categories/animation.m3u' },
  { label: 'iptv-org · Sports', url: 'https://iptv-org.github.io/iptv/categories/sports.m3u' },
  { label: 'iptv-org · News', url: 'https://iptv-org.github.io/iptv/categories/news.m3u' },
  { label: 'iptv-org · Science', url: 'https://iptv-org.github.io/iptv/categories/science.m3u' },
]);

export class SbcLiveTvGuide extends BaseElement {
  private _channels: ReadonlyArray<LiveChannelLike> = [];
  private _importedChannels: LiveChannelLike[] = [];
  private _programs: ReadonlyArray<LiveProgramLike> = [];
  private _timers: ReadonlyArray<LiveTimerLike> = [];
  private _supportsDvr = false;
  private _playlistStatus = 'Showing verified 24/7 live public IPTV broadcasts — or import any .m3u playlist below.';

  set channels(list: ReadonlyArray<LiveChannelLike> | null | undefined) {
    this._channels = Array.isArray(list) ? list : [];
    this.render();
  }

  set programs(list: ReadonlyArray<LiveProgramLike> | null | undefined) {
    this._programs = Array.isArray(list) ? list : [];
    this.render();
  }

  set timers(list: ReadonlyArray<LiveTimerLike> | null | undefined) {
    this._timers = Array.isArray(list) ? list : [];
    this.render();
  }

  set supportsDvr(flag: boolean) {
    this._supportsDvr = Boolean(flag);
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  importM3uText(rawM3u: string, sourceLabel: string): number {
    const parsed = parseM3uPlaylist(rawM3u, { maxChannels: 40, httpsOnly: true });

    this._importedChannels = parsed.map((c, idx) => ({
      id: `m3u-${idx + 1}-${c.id}`,
      title: c.title,
      streamUrl: c.streamUrl,
      group: c.group || sourceLabel,
    }));

    this._playlistStatus =
      parsed.length > 0
        ? `Imported ${parsed.length} HTTPS IPTV channels from ${sourceLabel}.`
        : `No playable HTTPS streams found in ${sourceLabel}.`;

    this.render();
    return parsed.length;
  }

  async loadM3uUrl(url: string, label?: string): Promise<void> {
    const trimmed = url.trim();
    if (!trimmed) return;

    this._playlistStatus = `Loading IPTV playlist: ${label || trimmed}...`;
    this.render();

    try {
      const res = await fetch(trimmed);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      this.importM3uText(text, label || trimmed);
    } catch (err: unknown) {
      this._playlistStatus = `Failed to load IPTV playlist (${err instanceof Error ? err.message : String(err)}).`;
      this.render();
    }
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const channels = [...this._channels, ...this._importedChannels];
    const programs = this._programs || [];
    const timers = this._timers || [];

    root.innerHTML = `
      <style>${LIVE_TV_GUIDE_STYLES}</style>
      <div class="wrap">
        <div class="iptv-bar">
          <div class="iptv-title">
            <strong>Live IPTV &amp; M3U Tuner</strong>
            <span class="iptv-sub">Real 24/7 HLS broadcast feeds + live M3U import</span>
          </div>
          <form id="iptv-m3u-form" class="iptv-form">
            <input id="iptv-m3u-url" type="text" placeholder="Paste any public IPTV .m3u playlist URL..." aria-label="IPTV M3U playlist URL" />
            <button type="submit" class="tune">Load M3U</button>
            <button id="btn-m3u-file" type="button">Open .m3u File</button>
            <input id="m3u-file-input" class="file-input" type="file" accept=".m3u,.m3u8,text/plain" />
          </form>
          <div class="preset-row">
            ${PUBLIC_IPTV_PLAYLISTS.map(
              (p) => `<button type="button" data-m3u-preset="${escapeHtml(p.url)}" data-m3u-label="${escapeHtml(p.label)}">${escapeHtml(p.label)}</button>`,
            ).join('')}
          </div>
          <div class="status">${escapeHtml(this._playlistStatus)}</div>
        </div>
        ${channels
          .map((ch) => {
            const chProgs = programs.filter((p) => p.channelId === ch.id);
            return `
              <div class="row">
                <div class="head">
                  <div class="ch-meta">
                    <span class="live-pill">LIVE</span>
                    <strong>${escapeHtml(ch.title)}</strong>
                    ${ch.group ? `<span class="tag-pill">${escapeHtml(ch.group)}</span>` : ''}
                  </div>
                  <button type="button" class="tune" data-action="tune" data-channel="${escapeHtml(ch.id)}" data-stream="${escapeHtml(ch.streamUrl || '')}" data-name="${escapeHtml(ch.title)}">Tune Live</button>
                </div>
                ${
                  chProgs.length > 0
                    ? `<div class="progs">${chProgs
                        .map(
                          (p) => `<div class="prog">
                            <span>${escapeHtml(p.title)}</span>
                            ${this._supportsDvr ? `<button type="button" data-action="record" data-program="${escapeHtml(p.id)}" data-channel="${escapeHtml(ch.id)}" data-name="${escapeHtml(p.title)}">Record</button>` : ''}
                          </div>`,
                        )
                        .join('')}</div>`
                    : ''
                }
              </div>
            `;
          })
          .join('')}
        ${timers.length > 0 ? `<div class="row"><strong>Scheduled DVR Timers (${timers.length})</strong>${timers.map((t) => `<div class="head"><span>${escapeHtml(t.name)} — ${escapeHtml(t.status || 'Scheduled')}</span><button type="button" data-action="cancel-timer" data-timer="${escapeHtml(t.id)}" data-name="${escapeHtml(t.name)}">Cancel</button></div>`).join('')}</div>` : ''}
      </div>
    `;

    this.bindGuideEvents(root);
  }

  private bindGuideEvents(root: ShadowRoot): void {
    const form = root.querySelector('#iptv-m3u-form') as HTMLFormElement | null;
    const urlInput = root.querySelector('#iptv-m3u-url') as HTMLInputElement | null;
    const fileInput = root.querySelector('#m3u-file-input') as HTMLInputElement | null;

    form?.addEventListener('submit', (e: Event) => {
      e.preventDefault();
      if (urlInput?.value.trim()) void this.loadM3uUrl(urlInput.value);
    });

    root.querySelector('#btn-m3u-file')?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (file) this.importM3uText(await file.text(), file.name);
      fileInput.value = '';
    });

    root.querySelectorAll('button[data-m3u-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const presetUrl = btn.getAttribute('data-m3u-preset') || '';
        const presetLabel = btn.getAttribute('data-m3u-label') || undefined;
        void this.loadM3uUrl(presetUrl, presetLabel);
      });
    });

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-livetv-action', {
          action: btn.getAttribute('data-action'),
          channelId: btn.getAttribute('data-channel'),
          streamUrl: btn.getAttribute('data-stream') || undefined,
          programId: btn.getAttribute('data-program'),
          timerId: btn.getAttribute('data-timer'),
          name: btn.getAttribute('data-name'),
        });
      });
    });
  }
}
