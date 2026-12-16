import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_DESIGN_TOKENS } from '@openwebclient/ui-kit/tokens';

/** Gallery image record with optional camera EXIF metadata for `SbcPhotoViewer`. */
export interface PhotoItem {
  id: string;
  title: string;
  url: string;
  takenAt?: string;
  camera?: string;
  resolution?: string;
}

export class SbcPhotoViewer extends BaseElement {
  private _photos: ReadonlyArray<PhotoItem> = [];
  private _index = 0;
  private _slideshow = false;

  set photos(list: ReadonlyArray<PhotoItem> | null | undefined) {
    this._photos = Array.isArray(list) ? list : [];
    this._index = 0;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const total = this._photos.length;
    const active = this._photos[this._index] ?? null;

    root.innerHTML = `
      <style>
        .viewer { background:${SBC_DESIGN_TOKENS.surface}; border:1px solid ${SBC_DESIGN_TOKENS.border}; border-radius:${SBC_DESIGN_TOKENS.radiusMd}; padding:1rem; color:${SBC_DESIGN_TOKENS.text}; font-family:${SBC_DESIGN_TOKENS.fontSans}; display:grid; gap:0.75rem; }
        .row { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; }
        .stage { background:${SBC_DESIGN_TOKENS.surfaceDeep}; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; padding:1rem; text-align:center; min-height:180px; display:grid; place-items:center; }
        .exif { color:${SBC_DESIGN_TOKENS.textMuted}; font-size:0.78rem; font-family:${SBC_DESIGN_TOKENS.fontMono}; }
        button { padding:0.4rem 0.75rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; border:1px solid ${SBC_DESIGN_TOKENS.borderStrong}; background:${SBC_DESIGN_TOKENS.surfaceAlt}; color:${SBC_DESIGN_TOKENS.text}; cursor:pointer; font-weight:600; }
      </style>
      <section class="viewer" aria-label="${escapeHtml(tComponent('photos.viewer', 'Photo Gallery Lightbox'))}">
        <div class="row">
          <strong>${escapeHtml(active?.title || 'Photo Gallery')} (${total ? `${this._index + 1}/${total}` : '0/0'})</strong>
          <div class="row">
            <button type="button" data-action="prev" ${total <= 1 ? 'disabled' : ''}>Prev</button>
            <button type="button" data-action="next" ${total <= 1 ? 'disabled' : ''}>Next</button>
            <button type="button" data-action="slideshow">${this._slideshow ? 'Stop Slideshow' : 'Play Slideshow'}</button>
          </div>
        </div>
        <div class="stage">
          ${active ? `<img src="${escapeHtml(active.url)}" alt="${escapeHtml(active.title)}" style="max-width:100%;max-height:360px;border-radius:6px;" />` : '<span>No photos available</span>'}
        </div>
        ${active ? `<div class="exif">${escapeHtml([active.camera, active.resolution, active.takenAt].filter(Boolean).join(' · ') || 'EXIF unavailable')}</div>` : ''}
      </section>
    `;

    root.querySelector('button[data-action="prev"]')?.addEventListener('click', () => {
      this._index = (this._index - 1 + total) % Math.max(1, total);
      this.render();
      emitComponentEvent(this, 'sbc-photo-action', { action: 'navigate', index: this._index, photo: this._photos[this._index] });
    });
    root.querySelector('button[data-action="next"]')?.addEventListener('click', () => {
      this._index = (this._index + 1) % Math.max(1, total);
      this.render();
      emitComponentEvent(this, 'sbc-photo-action', { action: 'navigate', index: this._index, photo: this._photos[this._index] });
    });
    root.querySelector('button[data-action="slideshow"]')?.addEventListener('click', () => {
      this._slideshow = !this._slideshow;
      this.render();
      emitComponentEvent(this, 'sbc-photo-action', { action: 'slideshow', active: this._slideshow });
    });
  }
}
