import {
  canPlayAmbientPreview,
  detectRuntimeAmbientPreviewGate,
  teardownAmbientVideo,
  type AmbientPreviewGateInput,
} from '../ambientPreviewGate.ts';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '../domUtils.ts';
import { computeProgressPercent } from './SbcProgressBar.ts';

/** Media card summary metadata, optional poster artwork, ambient preview URL, and watch progress (`0..100`). */
export interface MediaCardData {
  id: string;
  title: string;
  kind?: string;
  rating?: string;
  durationLabel?: string;
  progressPct?: number;
  posterUrl?: string;
  previewUrl?: string;
  [key: string]: unknown;
}

const CARD_STYLES = `
.card{position:relative;overflow:hidden;width:100%;text-align:start;background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border,rgba(255,255,255,.08));border-radius:var(--sbc-radius-md,10px);padding:.9rem;color:var(--sbc-text,#f5f7fa);cursor:pointer;font-family:var(--sbc-font-sans,system-ui,sans-serif);display:grid;gap:.32rem;transition:transform var(--sbc-duration-fast,140ms) var(--sbc-ease-spring,ease),border-color var(--sbc-duration-fast,140ms) ease,box-shadow var(--sbc-duration-fast,140ms) ease}
.card:focus-visible,.card:hover{border-color:var(--sbc-border-accent,#fff);outline:none;transform:translateY(-3px);box-shadow:var(--sbc-card-hover-shadow,0 18px 36px rgba(0,0,0,.72))}
.media-box{position:relative;aspect-ratio:16/9;border-radius:7px;overflow:hidden;background:var(--sbc-tint-subtle, rgba(255,255,255,.04));margin-bottom:.35rem}
.poster,.preview-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.preview-video{z-index:1;opacity:.96}
.badge{display:inline-block;width:fit-content;font-size:.68rem;font-weight:700;letter-spacing:.08em;background:var(--sbc-tint-subtle, rgba(255,255,255,.06));color:var(--sbc-text-secondary,#cbd2dc);border:1px solid var(--sbc-border,rgba(255,255,255,.1));padding:.14rem .48rem;border-radius:4px}
.title{font-weight:700;font-size:.94rem}
.meta{font-size:.78rem;color:var(--sbc-text-muted,#8b93a4)}
.bar{height:3px;background:var(--sbc-tint-hover, rgba(255,255,255,.14));border-radius:999px;overflow:hidden;margin-top:.25rem}
.fill{height:100%;background:var(--sbc-primary,#e50914)}
`;

export class SbcMediaCard extends BaseElement {
  static observedAttributes = ['preview-url'];
  private _item: MediaCardData | null = null;
  private _previewUrl = '';
  private _previewGate: AmbientPreviewGateInput | null = null;
  private _previewMounted = false;

  set item(val: MediaCardData | null | undefined) {
    this._item = val ?? null;
    this.stopPreview(false);
    this.render();
  }

  get previewUrl(): string {
    return this._previewUrl || this.getAttribute?.('preview-url') || (typeof this._item?.previewUrl === 'string' ? this._item.previewUrl : '');
  }

  set previewUrl(val: string | null | undefined) {
    this._previewUrl = typeof val === 'string' ? val.trim() : '';
    this.stopPreview(false);
    this.render();
  }

  get previewGate(): AmbientPreviewGateInput | null { return this._previewGate; }
  set previewGate(val: AmbientPreviewGateInput | null | undefined) {
    this._previewGate = val ?? null;
    if (!this.isPreviewAllowed()) this.stopPreview(true);
  }

  attributeChangedCallback(name: string, _prev: string | null, next: string | null): void {
    if (name === 'preview-url') {
      this._previewUrl = next?.trim() ?? '';
      this.stopPreview(false);
      this.render();
    }
  }

  connectedCallback(): void {
    this.render();
  }

  override disconnectedCallback(): void {
    this.stopPreview(false);
    super.disconnectedCallback();
  }

  private isPreviewAllowed(): boolean {
    return Boolean(this.previewUrl) && canPlayAmbientPreview(detectRuntimeAmbientPreviewGate(this._previewGate ?? undefined));
  }

  private startPreview(): void {
    if (this._previewMounted || !this.isPreviewAllowed()) return;
    const url = this.previewUrl;
    const root = this.shadowRoot;
    if (!root || !url) return;

    const slot = root.querySelector('.preview-slot');
    if (typeof document !== 'undefined' && slot && typeof Reflect.get(slot, 'appendChild') === 'function') {
      const video = document.createElement('video');
      Object.assign(video, { className: 'preview-video', muted: true, playsInline: true, loop: true, autoplay: true, preload: 'metadata', src: url });
      for (const attr of ['muted', 'playsinline', 'loop']) video.setAttribute(attr, '');

      slot.appendChild(video);
      this._previewMounted = true;
      return;
    }

    this._previewMounted = true;
    this.render();
  }

  private stopPreview(rerender: boolean): void {
    teardownAmbientVideo(this.shadowRoot, 'video');
    if (!this._previewMounted) return;
    this._previewMounted = false;
    if (rerender && typeof document === 'undefined') this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    teardownAmbientVideo(root, 'video');

    const item = this._item;
    if (!item) { root.innerHTML = ''; return; }

    const progress = typeof item.progressPct === 'number' ? computeProgressPercent(item.progressPct, 100) : 0;
    const posterUrl = typeof item.posterUrl === 'string' ? item.posterUrl : '';
    const url = this.previewUrl;
    const showVideo = this._previewMounted && Boolean(url) && this.isPreviewAllowed();
    const showMedia = Boolean(posterUrl || url);

    root.innerHTML = `<style>${CARD_STYLES}</style><button type="button" class="card" data-id="${escapeHtml(item.id)}">${showMedia ? `<div class="media-box">${posterUrl ? `<img class="poster" src="${escapeHtml(posterUrl)}" alt="" />` : ''}<div class="preview-slot">${showVideo ? `<video class="preview-video" src="${escapeHtml(url)}" muted autoplay playsinline loop preload="metadata"></video>` : ''}</div></div>` : ''}<span class="badge">${escapeHtml(item.kind || 'MEDIA')}</span><div class="title">${escapeHtml(item.title)}</div><div class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.durationLabel || '45m')}</div>${progress > 0 ? `<div class="bar"><div class="fill" style="width:${progress}%"></div></div>` : ''}</button>`;

    const cardBtn = root.querySelector('button.card');
    cardBtn?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-card-select', { id: item.id, item });
      emitComponentEvent(this, 'sbc-select-item', { id: item.id, item });
    });

    cardBtn?.addEventListener('mouseenter', () => this.startPreview());
    cardBtn?.addEventListener('focus', () => this.startPreview());
    cardBtn?.addEventListener('mouseleave', () => this.stopPreview(true));
    cardBtn?.addEventListener('blur', () => this.stopPreview(true));
  }
}
