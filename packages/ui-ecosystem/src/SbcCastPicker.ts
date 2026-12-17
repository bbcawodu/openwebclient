import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

/** Remote cast capability flag, active session ID, and discovered companion targets. */
export interface CastPickerState {
  supported: boolean;
  selectedSessionId?: string | null;
  sessions?: ReadonlyArray<{ id: string; deviceName?: string; nowPlaying?: string | null; [key: string]: unknown }>;
}

export class SbcCastPicker extends BaseElement {
  private _state: CastPickerState = { supported: false, selectedSessionId: null, sessions: [] };

  set castState(val: CastPickerState | null | undefined) {
    this._state = val || { supported: false, selectedSessionId: null, sessions: [] };
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const st = this._state || { supported: false, sessions: [] };

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.box{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.6rem}
.row{display:flex;gap:.5rem;flex-wrap:wrap}
button{padding:.45rem .75rem;border-radius:8px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font-weight:600}
button.active{border-color:var(--sbc-primary);background:rgba(229,9,20,.18)}
.muted{color:var(--sbc-text-muted);font-size:.85rem}
</style><div class="box"><strong>Remote Cast &amp; Companion Sessions</strong>${!st.supported ? '<div class="muted">Remote casting is not supported by the active backend adapter.</div>' : `<div class="row">${(st.sessions || []).map((s) => `<button type="button" class="${s.id === st.selectedSessionId ? 'active' : ''}" data-session="${escapeHtml(s.id)}">${escapeHtml(s.deviceName)}${s.nowPlaying ? ` [Playing: ${escapeHtml(s.nowPlaying)}]` : ''}</button>`).join('')}</div>${st.selectedSessionId ? '<div class="row"><button type="button" data-cmd="Play">Remote Play</button><button type="button" data-cmd="Pause">Remote Pause</button><button type="button" data-cmd="Stop">Remote Stop</button></div>' : ''}`}</div>`;

    root.querySelectorAll('button[data-session]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-cast-action', {
          action: 'select',
          sessionId: btn.getAttribute('data-session'),
        });
      });
    });

    root.querySelectorAll('button[data-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-cast-action', {
          action: 'command',
          sessionId: st.selectedSessionId,
          command: btn.getAttribute('data-cmd'),
        });
      });
    });
  }
}
