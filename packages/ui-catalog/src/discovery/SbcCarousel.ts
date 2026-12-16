import { getDefaultViewportReclaimer } from '@openwebclient/core/memory';
import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '@openwebclient/ui-kit/dom-utils';
import { subscribeTheme } from '@openwebclient/ui-kit/theme';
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
  private _lockedHeightPx = 260;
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
    this.registerCleanup(subscribeTheme(() => this.render()));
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
        const measured = typeof this.offsetHeight === 'number' && this.offsetHeight > 80 ? this.offsetHeight : 260;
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
          font-family: var(--sbc-font-sans, system-ui, -apple-system, sans-serif); margin-top: 1.6rem;
          content-visibility: auto; contain-intrinsic-size: auto ${this._lockedHeightPx}px;
        }
        .row-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.85rem; }
        h3 {
          margin: 0; font-family: var(--sbc-font-display, system-ui, sans-serif);
          font-size: 1.2rem; font-weight: 800; color: var(--sbc-text, #fff9ec); letter-spacing: -0.015em;
          display: inline-flex; align-items: center; gap: 0.5rem;
        }
        h3::before {
          content: ''; width: 4px; height: 1.05rem; border-radius: 999px;
          background: var(--sbc-brand-badge-gradient, linear-gradient(180deg, #ffd447, #ff2a85));
        }
        .count { font-size: 0.78rem; font-weight: 700; color: var(--sbc-primary, #ffd447); letter-spacing: 0.04em; text-transform: uppercase; }
        .rail {
          display: grid; grid-auto-flow: column; grid-auto-columns: minmax(245px, 278px);
          gap: 1.15rem; overflow-x: auto; padding: 0.5rem 0.2rem 1rem;
          scrollbar-color: var(--sbc-border-strong, #ff2a85) transparent; scrollbar-width: thin;
        }
        .rail-placeholder {
          min-height: ${Math.max(160, this._lockedHeightPx - 44)}px; border-radius: var(--sbc-radius-md, 14px);
          background: var(--sbc-surface-glass, rgba(23,13,48,0.45)); border: 1px dashed var(--sbc-border, rgba(255,212,71,0.3));
        }
        .card {
          text-align: start; background: var(--sbc-surface, #170d30);
          border: 2px solid var(--sbc-border, rgba(255,212,71,0.26));
          border-radius: var(--sbc-radius-md, 14px); padding: 0; color: var(--sbc-text, #fff9ec);
          cursor: pointer; overflow: hidden; box-shadow: var(--sbc-card-shadow, 0 14px 32px rgba(7,2,20,0.62));
          transition: transform var(--sbc-duration-base, 240ms) var(--sbc-ease-spring, cubic-bezier(0.22, 1, 0.36, 1)),
            border-color var(--sbc-duration-fast, 140ms) ease, box-shadow var(--sbc-duration-base, 240ms) ease;
        }
        .card:focus-visible, .card:hover {
          border-color: var(--sbc-border-accent, #ffd447); outline: none;
          transform: translateY(var(--sbc-hover-lift, -7px)) scale(var(--sbc-hover-scale, 1.035));
          box-shadow: var(--sbc-card-hover-shadow, 0 20px 44px rgba(255,42,133,0.3));
        }
        .thumb {
          position: relative; aspect-ratio: 16 / 9; width: 100%;
          display: flex; align-items: center; justify-content: center; overflow: hidden;
        }
        .thumb::after {
          content: ''; position: absolute; inset: auto 0 0 0; height: 48%;
          background: linear-gradient(180deg, transparent, rgba(11, 6, 23, 0.72)); pointer-events: none;
        }
        .thumb-play {
          position: relative; z-index: 1; width: 48px; height: 48px; border-radius: 999px;
          background: rgba(11,6,23,0.72); border: 2px solid var(--sbc-primary, #ffd447); color: var(--sbc-primary, #ffd447);
          display: grid; place-items: center; font-size: 1.05rem; opacity: 0.9;
          transition: transform var(--sbc-duration-fast, 140ms) var(--sbc-ease-spring, ease), background var(--sbc-duration-fast, 140ms) ease, color var(--sbc-duration-fast, 140ms) ease;
        }
        .card:hover .thumb-play, .card:focus-visible .thumb-play {
          background: var(--sbc-cta-gradient, linear-gradient(110deg, #ffd447, #ff2a85));
          color: var(--sbc-on-primary, #1a0a2e); border-color: transparent; transform: scale(1.14); opacity: 1;
        }
        .dur {
          position: absolute; z-index: 1; inset-inline-end: 0.6rem; bottom: 0.55rem;
          background: rgba(11,6,23,0.88); color: var(--sbc-text, #fff9ec); font-size: 0.72rem; font-weight: 800;
          padding: 0.18rem 0.48rem; border-radius: 6px; border: 1px solid var(--sbc-border, rgba(255,212,71,0.28));
        }
        .dur.live { background: var(--sbc-danger, #ff3b5c); color: #ffffff; border-color: transparent; }
        .kind {
          position: absolute; z-index: 1; inset-inline-start: 0.6rem; top: 0.55rem;
          background: rgba(11,6,23,0.82); color: var(--sbc-primary, #ffd447); font-size: 0.68rem; font-weight: 800;
          letter-spacing: 0.08em; padding: 0.18rem 0.5rem; border-radius: 6px;
          border: 1px solid rgba(255, 212, 71, 0.38); text-transform: uppercase;
        }
        .info { padding: 0.85rem 0.95rem 0.95rem; }
        .title { font-weight: 800; font-size: 0.97rem; margin-bottom: 0.28rem; line-height: 1.28; }
        .meta { font-size: 0.79rem; color: var(--sbc-text-muted, #c5a8e6); }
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
