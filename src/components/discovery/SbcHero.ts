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
  kind?: string;
  durationLabel?: string;
  backdropUrl?: string;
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
    const kind = typeof item.kind === 'string' && item.kind ? item.kind : 'FEATURED';
    const dur = typeof item.durationLabel === 'string' && item.durationLabel ? ` · ${item.durationLabel}` : '';
    const bgStyle =
      typeof item.backdropUrl === 'string' && item.backdropUrl
        ? `background-image: linear-gradient(95deg, rgba(9,13,22,0.95) 0%, rgba(9,13,22,0.72) 55%, rgba(9,13,22,0.35) 100%), url('${escapeHtml(item.backdropUrl)}'); background-size: cover; background-position: center;`
        : `background: radial-gradient(circle at 82% 24%, rgba(56,189,248,0.28), transparent 46%), radial-gradient(circle at 65% 85%, rgba(99,102,241,0.26), transparent 52%), linear-gradient(115deg, #090d16 0%, #111b31 58%, #172546 100%);`;

    root.innerHTML = `
      <style>
        .hero {
          position: relative; overflow: hidden; min-height: 270px;
          display: flex; flex-direction: column; justify-content: flex-end;
          border: 1px solid rgba(148,163,184,0.2); border-radius: 16px;
          padding: 2rem 2.25rem; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif;
          box-shadow: 0 20px 45px rgba(2,6,23,0.55);
        }
        .eyebrow { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.65rem; }
        .pill {
          font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;
          padding: 0.22rem 0.55rem; border-radius: 999px; background: rgba(56,189,248,0.2); color: #bae6fd;
          border: 1px solid rgba(56,189,248,0.35);
        }
        .meta { font-size: 0.85rem; color: #cbd5e1; font-weight: 500; }
        h2 { margin: 0 0 0.65rem; font-size: clamp(1.55rem, 2.8vw, 2.35rem); font-weight: 800; letter-spacing: -0.02em; line-height: 1.12; }
        p { margin: 0 0 1.35rem; color: #e2e8f0; max-width: 58ch; font-size: 0.98rem; line-height: 1.5; }
        .actions { display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; }
        button {
          padding: 0.72rem 1.35rem; border-radius: 8px; border: 2px solid transparent;
          font-weight: 700; font-size: 0.94rem; cursor: pointer; transition: transform 140ms ease, background 140ms ease;
        }
        button.play { background: #ffffff; color: #090d16; }
        button.play:hover { background: #e2e8f0; transform: translateY(-1px); }
        button.secondary { background: rgba(15,23,42,0.72); color: #f8fafc; border-color: rgba(148,163,184,0.45); }
        button.secondary:hover { background: rgba(30,41,59,0.92); transform: translateY(-1px); }
        button:focus-visible { border-color: #38bdf8; outline: 2px solid #38bdf8; outline-offset: 2px; }
      </style>
      <section class="hero" style="${bgStyle}">
        <div class="eyebrow">
          <span class="pill">${escapeHtml(kind)}</span>
          <span class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.year || '')}${escapeHtml(dur)}</span>
        </div>
        <h2>${escapeHtml(item.title)}</h2>
        <p>${escapeHtml(item.synopsis || '')}</p>
        <div class="actions">
          <button type="button" class="play" data-action="play">▶ Play Now</button>
          <button type="button" class="secondary" data-action="watchlist">+ My List</button>
          <button type="button" class="secondary" data-action="details">More Info</button>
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
