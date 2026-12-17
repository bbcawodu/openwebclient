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
          width: 100%; text-align: start; background: var(--sbc-surface, #14161d);
          border: 1px solid var(--sbc-border, rgba(255,255,255,0.08));
          border-radius: var(--sbc-radius-md, 10px); padding: 0.9rem; color: var(--sbc-text, #f5f7fa); cursor: pointer;
          font-family: var(--sbc-font-sans, system-ui, sans-serif); display: grid; gap: 0.32rem;
          transition: transform var(--sbc-duration-fast, 140ms) var(--sbc-ease-spring, ease),
            border-color var(--sbc-duration-fast, 140ms) ease, box-shadow var(--sbc-duration-fast, 140ms) ease;
        }
        .card:focus-visible, .card:hover {
          border-color: var(--sbc-border-accent, #ffffff); outline: none;
          transform: translateY(-3px); box-shadow: var(--sbc-card-hover-shadow, 0 18px 36px rgba(0,0,0,0.72));
        }
        .badge {
          display: inline-block; width: fit-content; font-size: 0.68rem; font-weight: 700; letter-spacing: 0.08em;
          background: rgba(255,255,255,0.06); color: var(--sbc-text-secondary, #cbd2dc);
          border: 1px solid var(--sbc-border, rgba(255,255,255,0.1)); padding: 0.14rem 0.48rem; border-radius: 4px;
        }
        .title { font-weight: 700; font-size: 0.94rem; }
        .meta { font-size: 0.78rem; color: var(--sbc-text-muted, #8b93a4); }
        .bar { height: 3px; background: rgba(255,255,255,0.14); border-radius: 999px; overflow: hidden; margin-top: 0.25rem; }
        .fill { height: 100%; width: ${progress}%; background: var(--sbc-primary, #e50914); }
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
