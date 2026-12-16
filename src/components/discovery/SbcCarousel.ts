import { getDefaultViewportReclaimer } from '../../core/viewportReclaimer.ts';
import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';
import { renderCarouselCardHtml } from './carouselCardMarkup.ts';

/** Focusable catalog rail card item rendered inside `SbcCarousel`. */
export interface CarouselCardItem {
  id: string;
  title: string;
  kind?: string;
  rating?: string;
  durationLabel?: string;
  posterUrl?: string;
  [key: string]: unknown;
}

export class SbcCarousel extends BaseElement {
  private _title = '';
  private _items: ReadonlyArray<CarouselCardItem> = [];
  private _reclaimed = false;
  private _lockedHeightPx = 250;
  private _unobserve: (() => void) | null = null;

  set titleText(val: string | null | undefined) {
    this._title = val || '';
    this.render();
  }

  set items(list: ReadonlyArray<CarouselCardItem> | null | undefined) {
    this._items = Array.isArray(list) ? list : [];
    this.render();
  }

  connectedCallback(): void {
    this._unobserve?.();
    this._unobserve = getDefaultViewportReclaimer().observe(this, {
      isPinned: () => Boolean(this.shadowRoot?.activeElement),
      onEnter: () => {
        if (!this._reclaimed) return;
        this._reclaimed = false;
        this.render();
      },
      onLeave: () => {
        if (this._reclaimed || this._items.length === 0) return;
        const measured = typeof this.offsetHeight === 'number' && this.offsetHeight > 80 ? this.offsetHeight : 250;
        this._lockedHeightPx = measured;
        this._reclaimed = true;
        this.render();
      },
    });
    this.render();
  }

  override disconnectedCallback(): void {
    this._unobserve?.();
    this._unobserve = null;
    this._reclaimed = false;
    super.disconnectedCallback();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const title = this._title || this.getAttribute('title') || 'Catalog Rail';
    const items = this._items || [];

    root.innerHTML = `
      <style>
        section {
          font-family: system-ui, -apple-system, sans-serif; margin-top: 1.5rem;
          content-visibility: auto; contain-intrinsic-size: auto ${this._lockedHeightPx}px;
        }
        .row-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.75rem; }
        h3 { margin: 0; font-size: 1.12rem; font-weight: 700; color: #f8fafc; letter-spacing: -0.01em; }
        .count { font-size: 0.78rem; color: #94a3b8; }
        .rail {
          display: grid; grid-auto-flow: column; grid-auto-columns: minmax(235px, 265px);
          gap: 1rem; overflow-x: auto; padding: 0.25rem 0.1rem 0.75rem;
          scrollbar-color: #334155 transparent; scrollbar-width: thin;
        }
        .rail-placeholder {
          min-height: ${Math.max(160, this._lockedHeightPx - 44)}px; border-radius: 12px;
          background: rgba(15,23,42,0.4); border: 1px dashed rgba(51,65,85,0.45);
        }
        .card {
          text-align: left; background: #0f172a; border: 2px solid rgba(51,65,85,0.65);
          border-radius: 12px; padding: 0; color: #f8fafc; cursor: pointer; overflow: hidden;
          transition: transform 150ms ease, border-color 150ms ease, box-shadow 150ms ease;
        }
        .card:focus-visible, .card:hover {
          border-color: #38bdf8; outline: none; transform: translateY(-4px);
          box-shadow: 0 12px 28px rgba(2,6,23,0.6);
        }
        .thumb {
          position: relative; aspect-ratio: 16 / 9; width: 100%;
          display: flex; align-items: center; justify-content: center; overflow: hidden;
        }
        .thumb-play {
          width: 42px; height: 42px; border-radius: 999px; background: rgba(9,13,22,0.72);
          border: 1px solid rgba(255,255,255,0.45); color: #ffffff;
          display: grid; place-items: center; font-size: 1rem; opacity: 0.85;
        }
        .card:hover .thumb-play { background: #ffffff; color: #090d16; opacity: 1; }
        .dur {
          position: absolute; right: 0.55rem; bottom: 0.5rem;
          background: rgba(9,13,22,0.88); color: #f8fafc; font-size: 0.72rem; font-weight: 700;
          padding: 0.16rem 0.42rem; border-radius: 5px;
        }
        .dur.live { background: #dc2626; color: #ffffff; }
        .kind {
          position: absolute; left: 0.55rem; top: 0.5rem;
          background: rgba(9,13,22,0.78); color: #bae6fd; font-size: 0.68rem; font-weight: 700;
          letter-spacing: 0.04em; padding: 0.16rem 0.45rem; border-radius: 5px;
        }
        .info { padding: 0.75rem 0.85rem 0.85rem; }
        .title { font-weight: 700; font-size: 0.94rem; margin-bottom: 0.25rem; line-height: 1.3; }
        .meta { font-size: 0.78rem; color: #94a3b8; }
      </style>
      <section>
        <div class="row-head">
          <h3>${escapeHtml(title)}</h3>
          <span class="count">${items.length} title${items.length === 1 ? '' : 's'}</span>
        </div>
        ${
          this._reclaimed
            ? '<div class="rail-placeholder" data-reclaimed="true" aria-hidden="true"></div>'
            : `<div class="rail">${items.map(renderCarouselCardHtml).join('')}</div>`
        }
      </section>
    `;

    if (this._reclaimed) return;

    root.querySelectorAll('.card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const item = items.find((entry) => entry.id === id);
        emitComponentEvent(this, 'sbc-select-item', { id, item });
      });
    });
  }
}
