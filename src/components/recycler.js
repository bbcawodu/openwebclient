import { escapeHtml } from './primitives.js';

const BaseElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

/**
 * Pure virtual-window calculation (`TVRecycler` parity) ensuring low-memory
 * Smart TVs and consoles only mount visible DOM nodes + small overscan buffer
 * even when browsing catalogs of 1,000–10,000+ items.
 */
export function computeVirtualWindow({
  totalItems = 0,
  itemSize = 212,
  viewportSize = 1080,
  scrollOffset = 0,
  overscan = 2,
} = {}) {
  const safeTotal = Math.max(0, Math.floor(totalItems));
  const safeItemSize = Math.max(1, Number(itemSize) || 212);
  const safeViewport = Math.max(safeItemSize, Number(viewportSize) || 1080);
  const safeScroll = Math.max(0, Number(scrollOffset) || 0);
  const safeOverscan = Math.max(0, Math.floor(overscan));

  if (safeTotal === 0) {
    return {
      startIndex: 0,
      endIndex: -1,
      visibleCount: 0,
      offsetPx: 0,
      totalWidthPx: 0,
    };
  }

  const firstVisible = Math.floor(safeScroll / safeItemSize);
  const itemsInView = Math.ceil(safeViewport / safeItemSize);
  const startIndex = Math.max(0, firstVisible - safeOverscan);
  const endIndex = Math.min(safeTotal - 1, firstVisible + itemsInView + safeOverscan);

  return {
    startIndex,
    endIndex,
    visibleCount: endIndex - startIndex + 1,
    offsetPx: startIndex * safeItemSize,
    totalWidthPx: safeTotal * safeItemSize,
  };
}

export class SbcRecyclerRail extends BaseElement {
  constructor() {
    super();
    this._items = [];
    this._title = 'Virtualized Catalog Rail';
    this._itemWidth = 212;
    this._scrollLeft = 0;
  }

  set titleText(val) {
    this._title = val || 'Virtualized Catalog Rail';
    this.render();
  }

  set items(list) {
    this._items = Array.isArray(list) ? list : [];
    this.render();
  }

  set itemWidth(px) {
    this._itemWidth = Math.max(120, Number(px) || 212);
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const viewportSize = this.clientWidth || 1080;
    const win = computeVirtualWindow({
      totalItems: this._items.length,
      itemSize: this._itemWidth,
      viewportSize,
      scrollOffset: this._scrollLeft,
      overscan: 2,
    });

    const slice =
      win.visibleCount > 0 ? this._items.slice(win.startIndex, win.endIndex + 1) : [];

    root.innerHTML = `
      <style>
        section { font-family: system-ui, sans-serif; margin-top: 1rem; }
        .head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.5rem; }
        h3 { margin: 0; font-size: 1rem; color: #e2e8f0; }
        .stats { font-size: 0.74rem; color: #94a3b8; }
        .viewport { overflow-x: auto; position: relative; height: 112px; }
        .track { position: relative; height: 100%; width: ${win.totalWidthPx}px; }
        .window {
          position: absolute; top: 0; left: ${win.offsetPx}px;
          display: flex; gap: 12px;
        }
        .card {
          width: ${this._itemWidth - 12}px; height: 96px; box-sizing: border-box;
          text-align: left; background: #0f172a; border: 2px solid #1e293b;
          border-radius: 8px; padding: 0.75rem; color: #f8fafc; cursor: pointer;
          flex-shrink: 0;
        }
        .card:focus-visible, .card:hover { border-color: #38bdf8; outline: none; }
        .title { font-weight: 600; font-size: 0.88rem; margin-bottom: 0.25rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .meta { font-size: 0.76rem; color: #94a3b8; }
      </style>
      <section>
        <div class="head">
          <h3>${escapeHtml(this._title)}</h3>
          <span class="stats">Mounted ${slice.length} / ${this._items.length} nodes</span>
        </div>
        <div class="viewport">
          <div class="track">
            <div class="window">
              ${slice
                .map(
                  (item) => `
                    <button type="button" class="card" data-focusable="true" data-id="${escapeHtml(item.id)}">
                      <div class="title">${escapeHtml(item.title)}</div>
                      <div class="meta">${escapeHtml(item.kind || 'MEDIA')} · ${escapeHtml(item.rating || 'NR')}</div>
                    </button>
                  `,
                )
                .join('')}
            </div>
          </div>
        </div>
      </section>
    `;

    const vp = root.querySelector('.viewport');
    if (vp) {
      vp.scrollLeft = this._scrollLeft;
      vp.addEventListener('scroll', () => {
        if (Math.abs(vp.scrollLeft - this._scrollLeft) >= this._itemWidth / 2) {
          this._scrollLeft = vp.scrollLeft;
          this.render();
        }
      });
    }

    root.querySelectorAll('.card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const item = this._items.find((entry) => entry.id === id);
        this.dispatchEvent(
          new CustomEvent('sbc-select-item', {
            bubbles: true,
            composed: true,
            detail: { id, item },
          }),
        );
      });
    });
  }
}
