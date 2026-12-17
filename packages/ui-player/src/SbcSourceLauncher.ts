import type { EventBus } from '@openwebclient/core/types';
import type { DeviceContext } from '@openwebclient/platform/types';
import { BaseElement, emitComponentEvent, ensureShadowRoot } from '@openwebclient/ui-kit/dom-utils';
import type { SbcVideoPlayer } from './SbcVideoPlayer.ts';
import {
  bindSourceLauncherEvents,
  formatFileSize,
  isSubtitleFileName,
  readStoredGatewayUrl,
  renderLocalPlaylistHtml,
  renderSourceLauncherMarkup,
  writeStoredGatewayUrl,
  type LocalMediaEntry,
} from './sourceLauncherHelpers.ts';

export class SbcSourceLauncher extends BaseElement {
  private _mounted = false;
  private _queue: LocalMediaEntry[] = [];
  private _activeIndex = -1;
  private _pendingSubtitle: { name: string; text: string } | null = null;
  private _deviceContext: Pick<DeviceContext, 'playbackProfile'> | null = null;
  private _eventBus: EventBus | null = null;
  private _gatewayUrl = readStoredGatewayUrl();

  set deviceContext(ctx: Pick<DeviceContext, 'playbackProfile'> | null | undefined) {
    this._deviceContext = ctx ?? null;
  }

  set eventBus(bus: EventBus | null | undefined) {
    this._eventBus = bus ?? null;
  }

  get queue(): ReadonlyArray<LocalMediaEntry> {
    return this._queue;
  }

  getPlayerElement(): SbcVideoPlayer | null {
    return (this.shadowRoot?.querySelector('#source-player') as SbcVideoPlayer | null) ?? null;
  }

  connectedCallback(): void {
    this.ensureDom();
  }

  stop(): void {
    this.getPlayerElement()?.stop?.();
  }

  clearQueue(): void {
    for (const entry of this._queue) {
      try {
        URL.revokeObjectURL?.(entry.objectUrl);
      } catch {
        // Ignore revoke errors in synthetic DOM tests
      }
    }

    this._queue = [];
    this._activeIndex = -1;
    this.renderPlaylist();
  }

  override disconnectedCallback(): void {
    this.stop();
    this.clearQueue();
    super.disconnectedCallback();
  }

  async addLocalFiles(files: Iterable<File> | FileList | null | undefined): Promise<void> {
    if (!files) return;

    const list = Array.from(files);
    const addedMedia: LocalMediaEntry[] = [];

    for (const file of list) {
      if (isSubtitleFileName(file.name)) {
        const text = await file.text();
        this._pendingSubtitle = { name: file.name, text };
        continue;
      }

      const objectUrl = URL.createObjectURL(file);
      addedMedia.push({
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        sizeBytes: file.size,
        objectUrl,
        mimeType: file.type || 'video/mp4',
      });
    }

    if (addedMedia.length > 0 && this._pendingSubtitle) {
      addedMedia[0]!.subtitleName = this._pendingSubtitle.name;
      addedMedia[0]!.subtitleText = this._pendingSubtitle.text;
    }

    const startIndex = this._queue.length;
    this._queue = [...this._queue, ...addedMedia];
    this.renderPlaylist();

    if (addedMedia.length > 0) {
      await this.playQueueIndex(startIndex);
    } else if (this._pendingSubtitle && this._activeIndex >= 0) {
      const current = this._queue[this._activeIndex];
      if (current) {
        current.subtitleName = this._pendingSubtitle.name;
        current.subtitleText = this._pendingSubtitle.text;
        await this.playQueueIndex(this._activeIndex);
      }
    }
  }

  async playQueueIndex(index: number): Promise<void> {
    const entry = this._queue[index];
    const player = this.getPlayerElement();
    if (!entry || !player) return;

    this._activeIndex = index;
    this.renderPlaylist();
    this.setStatus(`Playing local file: ${entry.name} (${formatFileSize(entry.sizeBytes)})${entry.subtitleName ? ` · CC: ${entry.subtitleName}` : ''}`);

    player.playerState = {
      item: { title: entry.name },
      status: 'playing',
      playMethod: 'LocalFile',
      subtitleTrack: entry.subtitleText ? 'local' : 'off',
      subtitleTracks: entry.subtitleText ? ['off', 'local'] : ['off'],
    };

    await player.loadMedia({
      streamUrl: entry.objectUrl,
      format: 'direct',
      deviceContext: this._deviceContext,
      eventBus: this._eventBus,
      subtitlesText: entry.subtitleText ?? null,
      autoplay: true,
    });
    emitComponentEvent(this, 'sbc-source-loaded', { kind: 'local-file', title: entry.name });
  }

  async playNetworkSource(url: string, format = 'auto', subtitlesUrl = ''): Promise<void> {
    const trimmed = url.trim();
    const player = this.getPlayerElement();
    if (!trimmed || !player) return;

    const gateway = this._gatewayUrl.trim() || null;
    player.streamGatewayUrl = gateway;
    player.playerState = { item: { title: trimmed }, status: 'loading', playMethod: 'DirectStream' };
    this.setStatus(`Opening stream natively in OpenClient: ${trimmed}`);

    const res = await player.loadMedia({
      streamUrl: trimmed,
      format: format === 'auto' ? 'direct' : format,
      deviceContext: this._deviceContext,
      eventBus: this._eventBus,
      subtitlesUrl: subtitlesUrl.trim() || null,
      streamGatewayUrl: gateway,
      autoplay: true,
    });

    if (res) {
      this.setStatus(`Playing natively via ${res.activeEngine}: ${trimmed}`);
      emitComponentEvent(this, 'sbc-source-loaded', { kind: 'network', url: trimmed, engine: res.activeEngine });
    } else {
      this.setStatus('Could not open source natively — see Playback Error details below.');
    }
  }

  private ensureDom(): void {
    if (this._mounted) return;
    const root = ensureShadowRoot(this);
    if (!root) return;

    root.innerHTML = renderSourceLauncherMarkup(this._gatewayUrl);

    bindSourceLauncherEvents(root, {
      onAddFiles: (files) => { void this.addLocalFiles(files); },
      onGatewayChange: (url) => {
        this._gatewayUrl = url;
        writeStoredGatewayUrl(url);
        const player = this.getPlayerElement();
        if (player) player.streamGatewayUrl = url || null;
      },
      onPlayNetwork: (url, fmt, sub) => { void this.playNetworkSource(url, fmt, sub); },
      onPrevTrack: () => {
        if (this._queue.length > 0) void this.playQueueIndex((this._activeIndex - 1 + this._queue.length) % this._queue.length);
      },
      onNextTrack: () => {
        if (this._queue.length > 0) void this.playQueueIndex((this._activeIndex + 1) % this._queue.length);
      },
      onClearQueue: () => {
        this.stop();
        this.clearQueue();
        this.setStatus('Local playlist cleared and object URLs revoked.');
      },
    });

    this._mounted = true;
    this.renderPlaylist();
  }

  private renderPlaylist(): void {
    const host = this.shadowRoot?.querySelector('#playlist');
    if (!host) return;

    host.innerHTML = renderLocalPlaylistHtml(this._queue, this._activeIndex);
    host.querySelectorAll('button[data-track-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        void this.playQueueIndex(Number(btn.getAttribute('data-track-idx')));
      });
    });
  }

  private setStatus(msg: string): void {
    const el = this.shadowRoot?.querySelector('#source-status');
    if (el) el.textContent = msg;
  }
}
