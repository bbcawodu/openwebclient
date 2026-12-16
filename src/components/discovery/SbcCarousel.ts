import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';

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

const ARTWORK_PALETTES = [
  'linear-gradient(135deg, #0f172a 0%, #1d4ed8 52%, #0ea5e9 100%)',
  'linear-gradient(135deg, #1e1b4b 0%, #6d28d9 52%, #ec4899 100%)',
  'linear-gradient(135deg, #064e3b 0%, #0f766e 52%, #14b8a6 100%)',
  'linear-gradient(135deg, #451a03 0%, #b45309 52%, #f59e0b 100%)',
  'linear-gradient(135deg, #3b0764 0%, #9d174d 52%, #f43f5e 100%)',
  'linear-gradient(135deg, #172554 0%, #3730a3 52%, #6366f1 100%)',
];

function pickArtworkGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return ARTWORK_PALETTES[hash % ARTWORK_PALETTES.length] ?? ARTWORK_PALETTES[0]!;
}

export class SbcCarousel extends BaseElement {
  private _title = '';
  private _items: ReadonlyArray<CarouselCardItem> = [];

  set titleText(val: string | null | undefined) {
    this._title = val || '';
    this.render();
  }

  set items(list: ReadonlyArray<CarouselCardItem> | null | undefined) {
    this._items = Array.isArray(list) ? list : [];
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const title = this._title || this.getAttribute('title') || 'Catalog Rail';
    const items = this._items || [];

    root.innerHTML = `
      <style>
        section { font-family: system-ui, -apple-system, sans-serif; margin-top: 1.5rem; }
        .row-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.75rem; }
        h3 { margin: 0; font-size: 1.12rem; font-weight: 700; color: #f8fafc; letter-spacing: -0.01em; }
        .count { font-size: 0.78rem; color: #94a3b8; }
        .rail {
          display: grid; grid-auto-flow: column; grid-auto-columns: minmax(235px, 265px);
          gap: 1rem; overflow-x: auto; padding: 0.25rem 0.1rem 0.75rem;
          scrollbar-color: #334155 transparent; scrollbar-width: thin;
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
        <div class="rail">
          ${items
            .map((item) => {
              const durText = item.durationLabel || '45m';
              const isLive = durText.toUpperCase() === 'LIVE' || item.kind?.toUpperCase() === 'LIVE';
              const thumbBg = item.posterUrl
                ? `background: url('${escapeHtml(item.posterUrl)}') center/cover no-repeat;`
                : `background: ${pickArtworkGradient(`${item.id}-${item.title}`)};`;

              return `
                <button type="button" class="card" data-id="${escapeHtml(item.id)}">
                  <div class="thumb" style="${thumbBg}">
                    <span class="kind">${escapeHtml(item.kind || 'MEDIA')}</span>
                    <span class="thumb-play" aria-hidden="true">▶</span>
                    <span class="dur ${isLive ? 'live' : ''}">${escapeHtml(durText)}</span>
                  </div>
                  <div class="info">
                    <div class="title">${escapeHtml(item.title)}</div>
                    <div class="meta">${escapeHtml(item.rating || 'NR')} · Click to watch or inspect</div>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>
      </section>
    `;

    root.querySelectorAll('.card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const item = items.find((entry) => entry.id === id);
        emitComponentEvent(this, 'sbc-select-item', { id, item });
      });
    });
  }
}
