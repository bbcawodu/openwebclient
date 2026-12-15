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
  [key: string]: unknown;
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
        section { font-family: system-ui, sans-serif; margin-top: 1rem; }
        h3 { margin: 0 0 0.6rem; font-size: 1rem; color: #e2e8f0; }
        .rail {
          display: grid; grid-auto-flow: column; grid-auto-columns: minmax(190px, 220px);
          gap: 0.75rem; overflow-x: auto; padding-bottom: 0.4rem;
        }
        .card {
          text-align: left; background: #0f172a; border: 2px solid #1e293b;
          border-radius: 8px; padding: 0.85rem; color: #f8fafc; cursor: pointer;
        }
        .card:focus-visible, .card:hover { border-color: #38bdf8; outline: none; }
        .badge {
          display: inline-block; font-size: 0.72rem; background: #1e293b;
          color: #7dd3fc; padding: 0.15rem 0.45rem; border-radius: 4px; margin-bottom: 0.4rem;
        }
        .title { font-weight: 600; font-size: 0.92rem; margin-bottom: 0.25rem; }
        .meta { font-size: 0.78rem; color: #94a3b8; }
      </style>
      <section>
        <h3>${escapeHtml(title)}</h3>
        <div class="rail">
          ${items
            .map(
              (item) => `
                <button type="button" class="card" data-id="${escapeHtml(item.id)}">
                  <span class="badge">${escapeHtml(item.kind || 'MEDIA')}</span>
                  <div class="title">${escapeHtml(item.title)}</div>
                  <div class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.durationLabel || '45m')}</div>
                </button>
              `,
            )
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
