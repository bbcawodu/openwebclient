import type { SyncPlayGroup } from '@openwebclient/media-core/syncPlayController';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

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

    root.innerHTML = `
      <style>
        .box { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 1rem; color: #f8fafc; font-family: system-ui, sans-serif; display: grid; gap: 0.7rem; }
        .row { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
        button { padding: 0.45rem 0.75rem; border-radius: 6px; border: 1px solid #475569; background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600; }
        button.primary { background: #2563eb; border-color: #3b82f6; }
        .muted { color: #94a3b8; font-size: 0.85rem; }
      </style>
      <div class="box"><strong>SyncPlay Watch Party</strong>${body}</div>
    `;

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
