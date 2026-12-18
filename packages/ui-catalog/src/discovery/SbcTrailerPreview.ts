import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

/** Poster and trailer media URLs bound to a hover/focus `SbcTrailerPreview` card. */
export interface TrailerPreviewInput {
  itemId: string;
  title: string;
  posterUrl?: string;
  trailerUrl?: string;
}

const PREVIEW_CSS = `${SBC_INTERACTIVE_CSS}
:host{display:block;font-family:var(--sbc-font-sans);color:var(--sbc-text)}
.box{position:relative;border-radius:10px;overflow:hidden;background:var(--sbc-surface);border:1px solid var(--sbc-border);aspect-ratio:16/9}
img,video{width:100%;height:100%;object-fit:cover;display:block}
.hud{position:absolute;inset:auto 10px 10px 10px;display:flex;justify-content:space-between;align-items:center;background:rgba(8,9,13,.76);backdrop-filter:blur(10px);border:1px solid var(--sbc-hud-border, rgba(255,255,255,.1));padding:6px 10px;border-radius:8px}
button{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:6px;padding:4px 8px;cursor:pointer;font-size:11px;font-weight:700}
button:hover{background:var(--sbc-surface-elevated)}
`;

/** Hover/LRUD-focus muted trailer preview card with clean disconnect teardown. */
export class SbcTrailerPreview extends BaseElement {
  #item: TrailerPreviewInput = { itemId: '', title: '' };
  #active = false;
  #muted = true;
  #hoverTimer: ReturnType<typeof setTimeout> | null = null;
  #delayMs = 350;

  set item(value: TrailerPreviewInput) { this.#item = value; this.render(); }
  get item(): TrailerPreviewInput { return this.#item; }

  set delayMs(value: number) { this.#delayMs = Math.max(0, Number(value) || 0); }

  connectedCallback(): void { this.render(); }

  override disconnectedCallback(): void {
    this.#clearTimer();
    this.#active = false;
    super.disconnectedCallback();
  }

  #clearTimer(): void {
    if (this.#hoverTimer !== null) {
      clearTimeout(this.#hoverTimer);
      this.#hoverTimer = null;
    }
  }

  startPreview(): void {
    this.#clearTimer();
    if (!this.#item.trailerUrl) return;
    this.#active = true;
    emitComponentEvent(this, 'sbc-trailer-preview', { action: 'start', itemId: this.#item.itemId, muted: this.#muted });
    this.render();
  }

  stopPreview(): void {
    this.#clearTimer();
    if (!this.#active) return;
    this.#active = false;
    emitComponentEvent(this, 'sbc-trailer-preview', { action: 'stop', itemId: this.#item.itemId });
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const { title, posterUrl = '', trailerUrl = '' } = this.#item;
    const media = this.#active && trailerUrl
      ? `<video id="preview-video" src="${escapeHtml(trailerUrl)}" autoplay playsinline loop ${this.#muted ? 'muted' : ''}></video>`
      : `<img src="${escapeHtml(posterUrl)}" alt="${escapeHtml(title || 'Trailer preview')}" />`;

    root.innerHTML = `<style>${PREVIEW_CSS}</style>
      <div class="box" tabindex="0" aria-label="${escapeHtml(title || 'Trailer preview')}">
        ${media}
        <div class="hud">
          <strong>${escapeHtml(title)}</strong>
          <div>
            ${this.#active ? `<button id="btn-mute" type="button">${this.#muted ? 'Unmute' : 'Mute'}</button>` : ''}
            <button id="btn-toggle" type="button">${this.#active ? 'Stop' : 'Preview'}</button>
          </div>
        </div>
      </div>`;

    const box = root.querySelector<HTMLElement>('.box');
    const schedule = () => {
      this.#clearTimer();
      this.#hoverTimer = setTimeout(() => this.startPreview(), this.#delayMs);
    };
    box?.addEventListener('mouseenter', schedule);
    box?.addEventListener('focus', schedule);
    box?.addEventListener('mouseleave', () => this.stopPreview());
    box?.addEventListener('blur', () => this.stopPreview());

    root.querySelector('#btn-toggle')?.addEventListener('click', () => {
      if (this.#active) this.stopPreview();
      else this.startPreview();
    });
    root.querySelector('#btn-mute')?.addEventListener('click', () => {
      this.#muted = !this.#muted;
      emitComponentEvent(this, 'sbc-trailer-preview', { action: 'mute-toggle', itemId: this.#item.itemId, muted: this.#muted });
      this.render();
    });
  }
}
