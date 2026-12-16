import type { DownloadEntry } from '@openwebclient/media-core/downloadManager';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

export class SbcDownloadsPanel extends BaseElement {
  private _list: ReadonlyArray<Partial<DownloadEntry>> = [];

  set downloads(list: ReadonlyArray<Partial<DownloadEntry>> | null | undefined) {
    this._list = Array.isArray(list) ? list : [];
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const list = this._list || [];

    root.innerHTML = `
      <style>
        .box { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 1rem; color: #f8fafc; font-family: system-ui, sans-serif; display: grid; gap: 0.5rem; }
        .item { display: flex; justify-content: space-between; align-items: center; background: #1e293b; padding: 0.5rem 0.7rem; border-radius: 6px; }
        button { padding: 0.3rem 0.6rem; border-radius: 5px; border: 1px solid #475569; background: #0f172a; color: #f8fafc; cursor: pointer; }
        .muted { color: #94a3b8; font-size: 0.85rem; }
      </style>
      <div class="box">
        <strong>Offline Downloads (${list.length})</strong>
        ${
          list.length === 0
            ? '<div class="muted">No items queued for offline playback.</div>'
            : list
                .map((d) => `<div class="item"><span>${escapeHtml(d.title)} (${d.progressPct || 100}% · expires ${d.expiresInHours}h)</span><button type="button" data-id="${escapeHtml(d.id)}">Remove</button></div>`)
                .join('')
        }
      </div>
    `;

    root.querySelectorAll('button[data-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-download-action', {
          action: 'remove',
          itemId: btn.getAttribute('data-id'),
        });
      });
    });
  }
}
