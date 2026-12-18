import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
  isEditableEventTarget,
  tComponent,
} from '@openwebclient/ui-kit/dom-utils';
import { SBC_DESIGN_TOKENS, SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

/** Gallery image record with optional camera EXIF metadata for `SbcPhotoViewer`. */
export interface PhotoItem {
  id: string;
  title: string;
  url: string;
  takenAt?: string;
  camera?: string;
  resolution?: string;
}

const SLIDESHOW_INTERVAL_MS = 4500;

export class SbcPhotoViewer extends BaseElement {
  private _photos: ReadonlyArray<PhotoItem> = [];
  private _index = 0;
  private _slideshow = false;
  private _timer: ReturnType<typeof setInterval> | null = null;

  set photos(list: ReadonlyArray<PhotoItem> | null | undefined) {
    this._photos = Array.isArray(list) ? list : [];
    this._index = 0;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  override disconnectedCallback(): void {
    this.clearTimer();
    super.disconnectedCallback();
  }

  private clearTimer(): void {
    if (this._timer !== null) {
      clearInterval(this._timer);
      this._timer = null;
    }
  }

  private step(delta: number): void {
    const total = this._photos.length;
    if (total <= 1) return;

    this._index = (this._index + delta + total) % total;
    this.render();
    emitComponentEvent(this, 'sbc-photo-action', {
      action: 'navigate',
      index: this._index,
      photo: this._photos[this._index],
    });
  }

  private toggleSlideshow(): void {
    this._slideshow = !this._slideshow;
    this.clearTimer();

    if (this._slideshow && this._photos.length > 1) {
      this._timer = setInterval(() => this.step(1), SLIDESHOW_INTERVAL_MS);
    }

    this.render();
    emitComponentEvent(this, 'sbc-photo-action', { action: 'slideshow', active: this._slideshow });
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const total = this._photos.length;
    const active = this._photos[this._index] ?? null;
    const exif = active
      ? [active.camera, active.resolution, active.takenAt].filter(Boolean).join(' · ') || 'EXIF unavailable'
      : '';

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.viewer{position:relative;background:#040508;border:1px solid ${SBC_DESIGN_TOKENS.border};border-radius:${SBC_DESIGN_TOKENS.radiusLg};overflow:hidden;color:${SBC_DESIGN_TOKENS.text};font-family:${SBC_DESIGN_TOKENS.fontSans};box-shadow:${SBC_DESIGN_TOKENS.specularTop},0 24px 56px rgba(0,0,0,.72)}
.viewer:fullscreen,.viewer:-webkit-full-screen{width:100vw;height:100vh;border:0;border-radius:0;display:flex;flex-direction:column}
.stage{position:relative;aspect-ratio:16/9;min-height:260px;max-height:72vh;background:#000;display:grid;place-items:center;overflow:hidden}
.viewer:fullscreen .stage{flex:1;max-height:none;aspect-ratio:auto}
.stage img{max-width:100%;max-height:100%;object-fit:contain;display:block}
.hud-bar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.55rem;padding:.75rem 1rem;background:rgba(12,14,20,.92);border-top:1px solid var(--sbc-hud-border, rgba(255,255,255,.08))}
.meta-col{display:flex;flex-direction:column;gap:.18rem;min-width:0}
.exif{color:${SBC_DESIGN_TOKENS.textMuted};font-size:.74rem;font-family:${SBC_DESIGN_TOKENS.fontMono};font-variant-numeric:tabular-nums}
.actions{display:flex;align-items:center;gap:.45rem;flex-wrap:wrap}
button{min-height:36px;padding:.4rem .82rem;border-radius:999px;border:1px solid var(--sbc-hud-border, rgba(255,255,255,.14));background:var(--sbc-hud-hover, rgba(255,255,255,.07));color:#f5f7fa;cursor:pointer;font-weight:600;font-size:.8rem}
button:hover:not(:disabled){background:var(--sbc-hud-hover, rgba(255,255,255,.16));border-color:var(--sbc-hud-border-strong, rgba(255,255,255,.32))}
button:disabled{opacity:.42;cursor:not-allowed}
</style>
<section class="viewer" tabindex="-1" aria-label="${escapeHtml(tComponent('photos.viewer', 'Photo Gallery Lightbox'))}">
  <div class="stage">
    ${active ? `<img src="${escapeHtml(active.url)}" alt="${escapeHtml(active.title)}" />` : '<span>No photos available</span>'}
  </div>
  <div class="hud-bar">
    <div class="meta-col">
      <strong>${escapeHtml(active?.title || 'Photo Gallery')} <span data-numeric>(${total ? `${this._index + 1}/${total}` : '0/0'})</span></strong>
      ${active ? `<div class="exif">${escapeHtml(exif)}</div>` : ''}
    </div>
    <div class="actions">
      <button type="button" data-action="prev" ${total <= 1 ? 'disabled' : ''}>Prev</button>
      <button type="button" data-action="next" ${total <= 1 ? 'disabled' : ''}>Next</button>
      <button type="button" data-action="slideshow" aria-pressed="${this._slideshow ? 'true' : 'false'}">${this._slideshow ? 'Stop Slideshow' : 'Play Slideshow'}</button>
      <button type="button" data-action="fullscreen" aria-label="Toggle Fullscreen">Fullscreen</button>
    </div>
  </div>
</section>`;

    const viewer = root.querySelector('.viewer') as HTMLElement | null;
    root.querySelector('button[data-action="prev"]')?.addEventListener('click', () => this.step(-1));
    root.querySelector('button[data-action="next"]')?.addEventListener('click', () => this.step(1));
    root.querySelector('button[data-action="slideshow"]')?.addEventListener('click', () => this.toggleSlideshow());
    root.querySelector('button[data-action="fullscreen"]')?.addEventListener('click', () => {
      if (typeof document !== 'undefined' && document.fullscreenElement) void document.exitFullscreen?.().catch(() => {});
      else void viewer?.requestFullscreen?.().catch(() => {});
    });

    viewer?.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.defaultPrevented || isEditableEventTarget(e)) return;
      if (e.key === 'ArrowLeft') { e.preventDefault?.(); this.step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault?.(); this.step(1); }
    });
  }
}
