import {
  canPlayAmbientPreview,
  detectRuntimeAmbientPreviewGate,
  teardownAmbientVideo,
  type AmbientPreviewGateInput,
} from '@openwebclient/ui-kit';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { getActiveTheme, subscribeTheme } from '@openwebclient/ui-kit/theme';
import { HERO_ICONS, HERO_STYLES } from './heroStyles.ts';

/** Featured showcase title metadata displayed in the `SbcHero` cinema billboard. */
export interface HeroItemLike {
  id: string;
  title: string;
  synopsis?: string;
  rating?: string;
  year?: number | string | null;
  kind?: string;
  durationLabel?: string;
  backdropUrl?: string;
  posterUrl?: string;
  previewUrl?: string;
  [key: string]: unknown;
}

const DEFAULT_HERO_ITEM: HeroItemLike = Object.freeze({
  id: 'featured-1',
  title: 'Featured Program',
  synopsis: 'Unbranded reference media item composed for browser, Smart TV, and game console clients.',
  rating: 'PG',
  year: 2026,
  kind: 'FEATURE',
  durationLabel: '60m',
});

export class SbcHero extends BaseElement {
  static observedAttributes = ['preview-url', 'full-bleed'];
  private _item: HeroItemLike | null = null;
  private _previewUrl = '';
  private _previewGate: AmbientPreviewGateInput | null = null;
  private _previewActive = false;
  private _muted = true;
  private _autoplayPreview = false;
  private _fullBleed = false;

  get previewUrl(): string {
    return this._previewUrl || this.getAttribute?.('preview-url') || (typeof this._item?.previewUrl === 'string' ? this._item.previewUrl : '');
  }

  set previewUrl(val: string | null | undefined) {
    this._previewUrl = typeof val === 'string' ? val.trim() : '';
    this._previewActive = Boolean(this._previewUrl && this.isPreviewAllowed());
    this.render();
  }

  get previewGate(): AmbientPreviewGateInput | null { return this._previewGate; }
  set previewGate(val: AmbientPreviewGateInput | null | undefined) {
    this._previewGate = val ?? null;
    if (!this.isPreviewAllowed()) this._previewActive = false;
    this.render();
  }

  set item(val: HeroItemLike | null | undefined) {
    this._item = val || null;
    const explicitUrl = Boolean(this._previewUrl || this.getAttribute?.('preview-url'));
    this._previewActive = Boolean((this._autoplayPreview || explicitUrl) && this.previewUrl && this.isPreviewAllowed());
    this.render();
  }

  get autoplayPreview(): boolean { return this._autoplayPreview; }
  set autoplayPreview(val: boolean) {
    this._autoplayPreview = Boolean(val);
    this._previewActive = Boolean(this._autoplayPreview && this.previewUrl && this.isPreviewAllowed());
    this.render();
  }

  get fullBleed(): boolean { return this._fullBleed; }
  set fullBleed(val: boolean) {
    this._fullBleed = Boolean(val);
    this.toggleAttribute?.('full-bleed', this._fullBleed);
  }

  attributeChangedCallback(name: string, _prev: string | null, next: string | null): void {
    if (name === 'full-bleed') this._fullBleed = next !== null;
    if (name === 'preview-url') {
      this._previewUrl = next?.trim() ?? '';
      this._previewActive = Boolean(this._previewUrl && this.isPreviewAllowed());
      this.render();
    }
  }

  connectedCallback(): void {
    if (this.hasAttribute?.('full-bleed')) this._fullBleed = true;
    const attrPreview = this.getAttribute?.('preview-url')?.trim() ?? '';
    if (attrPreview) {
      this._previewUrl = attrPreview;
      this._previewActive = this.isPreviewAllowed();
    }

    this.registerCleanup(subscribeTheme(() => this.render()));
    this.render();
  }

  override disconnectedCallback(): void {
    teardownAmbientVideo(this.shadowRoot, 'video');
    super.disconnectedCallback();
  }

  private isPreviewAllowed(): boolean {
    return canPlayAmbientPreview(detectRuntimeAmbientPreviewGate(this._previewGate ?? undefined));
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    teardownAmbientVideo(root, 'video');

    const item = this._item || DEFAULT_HERO_ITEM;
    const theme = getActiveTheme();
    const kind = typeof item.kind === 'string' && item.kind ? item.kind : 'FEATURED';
    const dur = typeof item.durationLabel === 'string' && item.durationLabel ? ` · ${item.durationLabel}` : '';

    const artUrl = (typeof item.backdropUrl === 'string' && item.backdropUrl) || (typeof item.posterUrl === 'string' && item.posterUrl) || '';
    const previewUrl = this.previewUrl;
    const showVideo = this._previewActive && Boolean(previewUrl) && this.isPreviewAllowed();

    root.innerHTML = `<style>${HERO_STYLES}</style><section class="hero"><div class="hero-media">${artUrl ? `<img class="hero-img" src="${escapeHtml(artUrl)}" alt="" />` : ''}${showVideo ? `<video class="hero-video" src="${escapeHtml(previewUrl)}" ${artUrl ? `poster="${escapeHtml(artUrl)}"` : ''} autoplay playsinline loop preload="metadata" ${this._muted ? 'muted' : ''}></video>` : ''}<div class="hero-scrim-h" aria-hidden="true"></div><div class="hero-scrim-v" aria-hidden="true"></div></div><div class="hero-body"><div class="eyebrow"><span class="kind-pill">${escapeHtml(kind)}</span><span class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.year || '')}${escapeHtml(dur)}</span></div><h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.synopsis || '')}</p><div class="actions"><button type="button" class="cta play" data-action="play">${HERO_ICONS.play}<span>${escapeHtml(theme.brand.playCtaLabel)}</span></button><button type="button" class="cta secondary" data-action="watchlist">${HERO_ICONS.plus}<span>My List</span></button><button type="button" class="cta secondary" data-action="details">${HERO_ICONS.info}<span>More Info</span></button></div></div>${previewUrl ? `<div class="preview-controls">${showVideo ? `<button type="button" class="icon-btn" data-preview-mute="true" aria-label="${this._muted ? 'Unmute preview' : 'Mute preview'}">${this._muted ? HERO_ICONS.volOff : HERO_ICONS.volOn}<span>${this._muted ? 'Muted' : 'Sound'}</span></button>` : ''}<button type="button" class="icon-btn" data-preview-toggle="true" aria-pressed="${showVideo ? 'true' : 'false'}">${showVideo ? 'Stop Preview' : 'Preview'}</button></div>` : ''}</section>`;

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-hero-action', { action: btn.getAttribute('data-action'), item });
      });
    });

    root.querySelector('[data-preview-toggle]')?.addEventListener('click', () => {
      this._previewActive = !this._previewActive && this.isPreviewAllowed();
      this.render();
    });

    root.querySelector('[data-preview-mute]')?.addEventListener('click', () => {
      this._muted = !this._muted;
      this.render();
    });
  }
}
