import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '../domUtils.ts';
import { computeProgressPercent } from './SbcProgressBar.ts';

/** Media card summary metadata and optional watch progress percentage (`0..100`). */
export interface MediaCardData {
  id: string;
  title: string;
  kind?: string;
  rating?: string;
  durationLabel?: string;
  progressPct?: number;
  [key: string]: unknown;
}

export class SbcMediaCard extends BaseElement {
  private _item: MediaCardData | null = null;

  set item(val: MediaCardData | null | undefined) {
    this._item = val ?? null;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const item = this._item;
    if (!item) {
      root.innerHTML = '';
      return;
    }
    const progress =
      typeof item.progressPct === 'number' ? computeProgressPercent(item.progressPct, 100) : 0;

    root.innerHTML = `
      <style>
        .card {
          width: 100%; text-align: left; background: #0f172a; border: 2px solid #1e293b;
          border-radius: 8px; padding: 0.85rem; color: #f8fafc; cursor: pointer;
          font-family: system-ui, sans-serif; display: grid; gap: 0.3rem;
        }
        .card:focus-visible, .card:hover { border-color: #38bdf8; outline: none; }
        .badge { display: inline-block; width: fit-content; font-size: 0.72rem; background: #1e293b; color: #7dd3fc; padding: 0.14rem 0.45rem; border-radius: 4px; }
        .title { font-weight: 600; font-size: 0.92rem; }
        .meta { font-size: 0.78rem; color: #94a3b8; }
        .bar { height: 4px; background: #1e293b; border-radius: 999px; overflow: hidden; margin-top: 0.2rem; }
        .fill { height: 100%; width: ${progress}%; background: #38bdf8; }
      </style>
      <button type="button" class="card" data-id="${escapeHtml(item.id)}">
        <span class="badge">${escapeHtml(item.kind || 'MEDIA')}</span>
        <div class="title">${escapeHtml(item.title)}</div>
        <div class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.durationLabel || '45m')}</div>
        ${progress > 0 ? '<div class="bar"><div class="fill"></div></div>' : ''}
      </button>
    `;

    root.querySelector('button.card')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-card-select', { id: item.id, item });
      emitComponentEvent(this, 'sbc-select-item', { id: item.id, item });
    });
  }
}
