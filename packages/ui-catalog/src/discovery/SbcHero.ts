import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '@openwebclient/ui-kit/dom-utils';
import { getActiveTheme, subscribeTheme } from '@openwebclient/ui-kit/theme';
import { HERO_STYLES } from './heroStyles.ts';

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
  synopsis:
    'Unbranded reference media item composed for browser, Smart TV, and game console clients.',
  rating: 'PG',
  year: 2026,
  kind: 'FEATURE',
  durationLabel: '60m',
});

const PLAY_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
  '<polygon points="6 4 20 12 6 20 6 4"/></svg>';

const PLUS_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
  '<path d="M12 5v14"/><path d="M5 12h14"/></svg>';

const INFO_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';

const VOLUME_OFF_SVG =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/>' +
  '<line x1="17" y1="9" x2="23" y2="15"/></svg>';

const VOLUME_ON_SVG =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>' +
  '<path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export class SbcHero extends BaseElement {
  private _item: HeroItemLike | null = null;
  private _previewActive = false;
  private _muted = true;
  private _autoplayPreview = false;
  private _fullBleed = false;

  set item(val: HeroItemLike | null | undefined) {
    this._item = val || null;
    this._previewActive = Boolean(this._autoplayPreview && val?.previewUrl && !prefersReducedMotion());
    this.render();
  }

  get autoplayPreview(): boolean {
    return this._autoplayPreview;
  }

  set autoplayPreview(val: boolean) {
    this._autoplayPreview = Boolean(val);
    this._previewActive = Boolean(this._autoplayPreview && this._item?.previewUrl && !prefersReducedMotion());
    this.render();
  }

  get fullBleed(): boolean {
    return this._fullBleed;
  }

  set fullBleed(val: boolean) {
    this._fullBleed = Boolean(val);
    this.toggleAttribute?.('full-bleed', this._fullBleed);
  }

  connectedCallback(): void {
    if (this.hasAttribute?.('full-bleed')) this._fullBleed = true;
    this.registerCleanup(subscribeTheme(() => this.render()));
    this.render();
  }

  override disconnectedCallback(): void {
    this.teardownPreviewVideo();
    super.disconnectedCallback();
  }

  private teardownPreviewVideo(): void {
    const video = this.shadowRoot?.querySelector('video') as HTMLVideoElement | null;
    if (!video) return;
    video.pause?.();
    video.removeAttribute?.('src');
    video.load?.();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    this.teardownPreviewVideo();

    const item = this._item || DEFAULT_HERO_ITEM;
    const theme = getActiveTheme();
    const kind = typeof item.kind === 'string' && item.kind ? item.kind : 'FEATURED';
    const dur = typeof item.durationLabel === 'string' && item.durationLabel ? ` · ${item.durationLabel}` : '';

    const artUrl =
      (typeof item.backdropUrl === 'string' && item.backdropUrl) ||
      (typeof item.posterUrl === 'string' && item.posterUrl) ||
      '';
    const previewUrl = typeof item.previewUrl === 'string' && item.previewUrl ? item.previewUrl : '';
    const showVideo = this._previewActive && Boolean(previewUrl) && !prefersReducedMotion();

    root.innerHTML = `
      <style>${HERO_STYLES}</style>
      <section class="hero">
        <div class="hero-media">
          ${artUrl ? `<img class="hero-img" src="${escapeHtml(artUrl)}" alt="" />` : ''}
          ${
            showVideo
              ? `<video class="hero-video" src="${escapeHtml(previewUrl)}" ${artUrl ? `poster="${escapeHtml(artUrl)}"` : ''} autoplay playsinline loop ${this._muted ? 'muted' : ''}></video>`
              : ''
          }
          <div class="hero-scrim-h" aria-hidden="true"></div>
          <div class="hero-scrim-v" aria-hidden="true"></div>
        </div>
        <div class="hero-body">
          <div class="eyebrow">
            <span class="kind-pill">${escapeHtml(kind)}</span>
            <span class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.year || '')}${escapeHtml(dur)}</span>
          </div>
          <h2>${escapeHtml(item.title)}</h2>
          <p>${escapeHtml(item.synopsis || '')}</p>
          <div class="actions">
            <button type="button" class="cta play" data-action="play">${PLAY_SVG}<span>${escapeHtml(theme.brand.playCtaLabel)}</span></button>
            <button type="button" class="cta secondary" data-action="watchlist">${PLUS_SVG}<span>My List</span></button>
            <button type="button" class="cta secondary" data-action="details">${INFO_SVG}<span>More Info</span></button>
          </div>
        </div>
        ${
          previewUrl
            ? `<div class="preview-controls">
                ${
                  showVideo
                    ? `<button type="button" class="icon-btn" data-preview-mute="true" aria-label="${this._muted ? 'Unmute preview' : 'Mute preview'}">${this._muted ? VOLUME_OFF_SVG : VOLUME_ON_SVG}<span>${this._muted ? 'Muted' : 'Sound'}</span></button>`
                    : ''
                }
                <button type="button" class="icon-btn" data-preview-toggle="true" aria-pressed="${showVideo ? 'true' : 'false'}">${showVideo ? 'Stop Preview' : 'Preview'}</button>
              </div>`
            : ''
        }
      </section>
    `;

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-hero-action', {
          action: btn.getAttribute('data-action'),
          item,
        });
      });
    });

    root.querySelector('[data-preview-toggle]')?.addEventListener('click', () => {
      this._previewActive = !this._previewActive;
      this.render();
    });

    root.querySelector('[data-preview-mute]')?.addEventListener('click', () => {
      this._muted = !this._muted;
      this.render();
    });
  }
}
