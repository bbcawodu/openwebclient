import type { SyncPlayGroup } from '@openwebclient/media-core/syncPlayController';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

/** SyncPlay support flag, active room, and joinable watch-party list for `SbcSyncPlayPanel`. */
export interface SyncPlayPanelState {
  supported: boolean;
  activeGroup?: SyncPlayGroup | null;
  groups?: ReadonlyArray<SyncPlayGroup>;
}

export class SbcSyncPlayPanel extends BaseElement {
  private _state: SyncPlayPanelState = { supported: false, activeGroup: null, groups: [] };

  set syncState(val: SyncPlayPanelState | null | undefined) {
    this._state = val || { supported: false, activeGroup: null, groups: [] };
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const st = this._state || { supported: false, activeGroup: null, groups: [] };

    const body = !st.supported
      ? '<div class="muted">Not supported by the currently injected backend adapter.</div>'
      : st.activeGroup
        ? `
          <div>Active Room: <strong>${escapeHtml(st.activeGroup.name)}</strong> (${escapeHtml(st.activeGroup.state)} @ ${st.activeGroup.positionSec || 0}s)</div>
          <div class="muted">Members: ${escapeHtml((st.activeGroup.members || []).join(', '))}</div>
          <div class="row">
            <button type="button" class="primary" data-action="play">Sync Play</button>
            <button type="button" data-action="pause">Sync Pause</button>
            <button type="button" data-action="leave">Leave Room</button>
          </div>`
        : `
          <div class="row"><button type="button" class="primary" data-action="create">Create Watch Party</button></div>
          <div class="row">
            ${(st.groups || [])
              .map((g) => `<button type="button" data-action="join" data-group="${escapeHtml(g.id)}">Join "${escapeHtml(g.name)}" (${(g.members || []).length})</button>`)
              .join('')}
          </div>`;

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.box{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.7rem}
.row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}
button{padding:.45rem .75rem;border-radius:8px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font-weight:700}
button.primary{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);border-color:transparent}
.muted{color:var(--sbc-text-muted);font-size:.85rem}
</style><div class="box"><strong>SyncPlay Watch Party</strong>${body}</div>`;

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-syncplay-action', {
          action: btn.getAttribute('data-action'),
          groupId: btn.getAttribute('data-group'),
        });
      });
    });
  }
}
