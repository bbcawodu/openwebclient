import type { MediaEpisode } from '@openwebclient/backend-contract/types';
import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '@openwebclient/ui-kit/dom-utils';

/** Title synopsis, rating, and episode list rendered by `SbcContentDetails`. */
export interface ContentDetailsItem {
  id?: string;
  title?: string;
  rating?: string;
  year?: number | string | null;
  synopsis?: string;
  episodes?: ReadonlyArray<MediaEpisode>;
  [key: string]: unknown;
}

export class SbcContentDetails extends BaseElement {
  private _item: ContentDetailsItem | null = null;

  set item(val: ContentDetailsItem | null | undefined) {
    this._item = val || null;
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

    const episodes = Array.isArray(item.episodes) ? item.episodes : [];
    root.innerHTML = `
      <style>
        .panel {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1.25rem; color: #f8fafc; font-family: system-ui, sans-serif;
        }
        h2 { margin: 0 0 0.35rem; }
        .meta { color: #94a3b8; font-size: 0.85rem; margin-bottom: 0.75rem; }
        p { color: #cbd5e1; margin: 0 0 1rem; }
        .actions { display: flex; gap: 0.6rem; margin-bottom: 1rem; }
        button {
          padding: 0.5rem 0.9rem; border-radius: 6px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600;
        }
        button.primary { background: #2563eb; border-color: #3b82f6; }
        ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.45rem; }
        li button { width: 100%; text-align: left; }
      </style>
      <div class="panel">
        <h2>${escapeHtml(item.title)}</h2>
        <div class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.year || '')} · ${episodes.length} episodes</div>
        <p>${escapeHtml(item.synopsis || '')}</p>
        <div class="actions">
          <button type="button" class="primary" data-action="play">Play</button>
          <button type="button" data-action="watchlist">Toggle Watchlist</button>
          <button type="button" data-action="download">Download Offline</button>
        </div>
        <ul>
          ${episodes
            .map(
              (ep) =>
                `<li><button type="button" data-episode="${escapeHtml(ep.id)}">${escapeHtml(ep.title)} (${escapeHtml(ep.durationLabel || '24m')})</button></li>`,
            )
            .join('')}
        </ul>
      </div>
    `;

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-details-action', {
          action: btn.getAttribute('data-action'),
          item,
        });
      });
    });

    root.querySelectorAll('button[data-episode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const epId = btn.getAttribute('data-episode');
        const episode = episodes.find((e) => e.id === epId);
        emitComponentEvent(this, 'sbc-select-episode', { item, episode });
      });
    });
  }
}
