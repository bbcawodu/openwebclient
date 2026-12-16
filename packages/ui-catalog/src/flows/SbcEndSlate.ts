import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

/** Title summary displayed as the finished, up-next, or recommended item in `SbcEndSlate`. */
export interface EndSlateItem {
  id: string;
  title: string;
  rating?: string;
  durationLabel?: string;
  synopsis?: string;
  [key: string]: unknown;
}

/** Post-playback end-slate configuration including countdown seconds and recommendation pagination. */
export interface EndSlateConfig {
  completedItem?: EndSlateItem | null;
  upNextItem?: EndSlateItem | null;
  countdownSec?: number;
  recommendations?: ReadonlyArray<EndSlateItem>;
  pageSize?: number;
}

export class SbcEndSlate extends BaseElement {
  private _config: EndSlateConfig = { recommendations: [], pageSize: 3 };
  private _page = 0;

  set endSlateData(val: EndSlateConfig | null | undefined) {
    this._config = { recommendations: [], pageSize: 3, ...(val || {}) };
    this._page = 0;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const { completedItem, upNextItem, countdownSec = 0, recommendations = [], pageSize = 3 } = this._config;
    const totalPages = Math.max(1, Math.ceil(recommendations.length / pageSize));
    const safePage = Math.min(this._page, totalPages - 1);
    const pageItems = recommendations.slice(safePage * pageSize, (safePage + 1) * pageSize);

    root.innerHTML = `
      <style>
        .slate { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 1.25rem; color: #f8fafc; font-family: system-ui, sans-serif; display: grid; gap: 1rem; }
        .top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; }
        .actions { display: flex; gap: 0.55rem; flex-wrap: wrap; }
        .recs { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.65rem; }
        button { padding: 0.48rem 0.85rem; border-radius: 6px; border: 1px solid #475569; background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600; }
        button.primary { background: #2563eb; border-color: #3b82f6; }
        .card { text-align: left; display: grid; gap: 0.25rem; padding: 0.75rem; }
        .meta { color: #94a3b8; font-size: 0.78rem; }
      </style>
      <section class="slate" aria-label="Post-Playback End Slate">
        <div class="top">
          <div>
            <div class="meta">Finished: ${escapeHtml(completedItem?.title || 'Program')}</div>
            <strong>${upNextItem ? `Up Next: ${escapeHtml(upNextItem.title)}${countdownSec > 0 ? ` (${countdownSec}s)` : ''}` : 'More Like This'}</strong>
          </div>
          <div class="actions">
            ${upNextItem ? '<button type="button" class="primary" data-action="play-next">Play Next</button>' : ''}
            <button type="button" data-action="replay">Replay</button>
            <button type="button" data-action="back">Back to Home</button>
          </div>
        </div>
        ${
          pageItems.length > 0
            ? `<div class="recs">
                ${pageItems.map((item) => `<button type="button" class="card" data-rec-id="${escapeHtml(item.id)}"><strong>${escapeHtml(item.title)}</strong><span class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.durationLabel || '')}</span></button>`).join('')}
              </div>`
            : ''
        }
        ${
          totalPages > 1
            ? `<div class="actions">
                <button type="button" data-page="prev" ${safePage === 0 ? 'disabled' : ''}>Prev Page</button>
                <span class="meta">Page ${safePage + 1} / ${totalPages}</span>
                <button type="button" data-page="next" ${safePage >= totalPages - 1 ? 'disabled' : ''}>Next Page</button>
              </div>`
            : ''
        }
      </section>
    `;

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-action');
        emitComponentEvent(this, 'sbc-endslate-action', {
          action,
          item: action === 'play-next' ? upNextItem : completedItem,
        });
      });
    });

    root.querySelectorAll('button[data-rec-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-rec-id');
        const item = recommendations.find((r) => r.id === id) ?? null;
        emitComponentEvent(this, 'sbc-endslate-action', { action: 'select-similar', id, item });
      });
    });

    root.querySelectorAll('button[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = btn.getAttribute('data-page');
        this._page = dir === 'next' ? Math.min(totalPages - 1, safePage + 1) : Math.max(0, safePage - 1);
        this.render();
      });
    });
  }
}
