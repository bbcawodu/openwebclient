import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';

/** Featured showcase title metadata displayed in the `SbcHero` banner. */
export interface HeroItemLike {
  id: string;
  title: string;
  synopsis?: string;
  rating?: string;
  year?: number | string | null;
  [key: string]: unknown;
}

const DEFAULT_HERO_ITEM: HeroItemLike = Object.freeze({
  id: 'featured-1',
  title: 'Featured Program',
  synopsis:
    'Unbranded reference media item composed for browser, Smart TV, and game console clients.',
  rating: 'PG',
  year: 2026,
});

export class SbcHero extends BaseElement {
  private _item: HeroItemLike | null = null;

  set item(val: HeroItemLike | null | undefined) {
    this._item = val || null;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const item = this._item || DEFAULT_HERO_ITEM;

    root.innerHTML = `
      <style>
        .hero {
          background: linear-gradient(135deg, #0f172a, #1e293b);
          border: 1px solid #334155; border-radius: 10px;
          padding: 1.5rem; color: #f8fafc; font-family: system-ui, sans-serif;
        }
        .meta { font-size: 0.82rem; color: #94a3b8; margin-bottom: 0.4rem; }
        h2 { margin: 0 0 0.5rem; font-size: 1.45rem; }
        p { margin: 0 0 1rem; color: #cbd5e1; max-width: 62ch; font-size: 0.94rem; }
        .actions { display: flex; gap: 0.65rem; flex-wrap: wrap; }
        button {
          padding: 0.55rem 1rem; border-radius: 6px; border: 2px solid transparent;
          font-weight: 600; cursor: pointer;
        }
        button.play { background: #2563eb; color: #fff; }
        button.secondary { background: #0f172a; color: #e2e8f0; border-color: #475569; }
        button:focus-visible, button:hover { border-color: #38bdf8; outline: none; }
      </style>
      <section class="hero">
        <div class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.year || '')}</div>
        <h2>${escapeHtml(item.title)}</h2>
        <p>${escapeHtml(item.synopsis || '')}</p>
        <div class="actions">
          <button type="button" class="play" data-action="play">Play Now</button>
          <button type="button" class="secondary" data-action="details">Details</button>
          <button type="button" class="secondary" data-action="watchlist">+ Watchlist</button>
        </div>
      </section>
    `;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-hero-action', {
          action: btn.getAttribute('data-action'),
          item,
        });
      });
    });
  }
}
