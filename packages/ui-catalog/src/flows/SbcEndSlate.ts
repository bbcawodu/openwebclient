import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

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

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.slate{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1.25rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:1rem}
.top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.75rem}
.actions{display:flex;gap:.55rem;flex-wrap:wrap;align-items:center}
.recs{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:.65rem}
button{padding:.48rem .85rem;border-radius:8px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font-weight:700}
button:hover:not(:disabled){background:var(--sbc-surface-elevated)}
button.primary{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);border-color:transparent}
button:disabled{opacity:.45;cursor:not-allowed}
.card{text-align:start;display:grid;gap:.25rem;padding:.75rem}
.meta{color:var(--sbc-text-muted);font-size:.78rem;font-variant-numeric:tabular-nums}
</style><section class="slate" aria-label="Post-Playback End Slate"><div class="top"><div><div class="meta">Finished: ${escapeHtml(completedItem?.title || 'Program')}</div><strong>${upNextItem ? `Up Next: ${escapeHtml(upNextItem.title)}${countdownSec > 0 ? ` (${countdownSec}s)` : ''}` : 'More Like This'}</strong></div><div class="actions">${upNextItem ? '<button type="button" class="primary" data-action="play-next">Play Next</button>' : ''}<button type="button" data-action="replay">Replay</button><button type="button" data-action="back">Back to Home</button></div></div>${pageItems.length > 0 ? `<div class="recs">${pageItems.map((item) => `<button type="button" class="card" data-rec-id="${escapeHtml(item.id)}"><strong>${escapeHtml(item.title)}</strong><span class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.durationLabel || '')}</span></button>`).join('')}</div>` : ''}${totalPages > 1 ? `<div class="actions"><button type="button" data-page="prev" ${safePage === 0 ? 'disabled' : ''}>Prev Page</button><span class="meta">Page ${safePage + 1} / ${totalPages}</span><button type="button" data-page="next" ${safePage >= totalPages - 1 ? 'disabled' : ''}>Next Page</button></div>` : ''}</section>`;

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
