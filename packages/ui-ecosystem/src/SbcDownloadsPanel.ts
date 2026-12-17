import type { DownloadEntry } from '@openwebclient/media-core/downloadManager';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

export class SbcDownloadsPanel extends BaseElement {
  private _list: ReadonlyArray<Partial<DownloadEntry>> = [];

  set downloads(list: ReadonlyArray<Partial<DownloadEntry>> | null | undefined) { this._list = Array.isArray(list) ? list : []; this.render(); }
  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const list = this._list || [];

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.box{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.5rem}
.item{display:flex;justify-content:space-between;align-items:center;background:var(--sbc-surface-deep);padding:.5rem .7rem;border-radius:8px;font-variant-numeric:tabular-nums}
button{padding:.3rem .65rem;border-radius:6px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font-weight:600}
.muted{color:var(--sbc-text-muted);font-size:.85rem}
</style><div class="box"><strong>Offline Downloads (${list.length})</strong>${list.length === 0 ? '<div class="muted">No items queued for offline playback.</div>' : list.map((d) => `<div class="item"><span>${escapeHtml(d.title)} (${d.progressPct || 100}% · expires ${d.expiresInHours}h)</span><button type="button" data-id="${escapeHtml(d.id)}">Remove</button></div>`).join('')}</div>`;

    root.querySelectorAll('button[data-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-download-action', { action: 'remove', itemId: btn.getAttribute('data-id') });
      });
    });
  }
}
