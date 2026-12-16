import { getDefaultViewportReclaimer } from '@openwebclient/core/memory';
import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '@openwebclient/ui-kit/dom-utils';
import { computeVirtualWindow } from './computeVirtualWindow.ts';

/** Catalog card item rendered inside a virtualized `SbcRecyclerRail` window. */
export interface RecyclerRailItem {
  id: string;
  title: string;
  kind?: string;
  rating?: string;
  [key: string]: unknown;
}

export class SbcRecyclerRail extends BaseElement {
  private _items: ReadonlyArray<RecyclerRailItem> = [];
  private _title = 'Virtualized Catalog Rail';
  private _itemWidth = 212;
  private _scrollLeft = 0;
  private _reclaimed = false;
  private _unobserve: (() => void) | null = null;

  set titleText(val: string | null | undefined) {
    this._title = val || 'Virtualized Catalog Rail';
    this.render();
  }

  set items(list: ReadonlyArray<RecyclerRailItem> | null | undefined) {
    this._items = Array.isArray(list) ? list : [];
    this.render();
  }

  set itemWidth(px: number) {
    this._itemWidth = Math.max(120, Number(px) || 212);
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
    const viewportSize = this.clientWidth || 1080;
    const win = computeVirtualWindow({
      totalItems: this._items.length,
      itemSize: this._itemWidth,
      viewportSize,
      scrollOffset: this._scrollLeft,
      overscan: 2,
    });

    const slice =
      !this._reclaimed && win.visibleCount > 0
        ? this._items.slice(win.startIndex, win.endIndex + 1)
        : [];

    root.innerHTML = `
      <style>
        section { font-family: system-ui, sans-serif; margin-top: 1rem; content-visibility: auto; contain-intrinsic-size: auto 156px; }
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
          <span class="stats">Mounted ${slice.length} / ${this._items.length} nodes${this._reclaimed ? ' (reclaimed)' : ''}</span>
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

    if (this._reclaimed) return;

    const vp = root.querySelector('.viewport') as HTMLElement | null;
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
        emitComponentEvent(this, 'sbc-select-item', { id, item });
      });
    });
  }
}
