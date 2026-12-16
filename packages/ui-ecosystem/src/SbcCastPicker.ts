import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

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

    root.innerHTML = `
      <style>
        .box { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 1rem; color: #f8fafc; font-family: system-ui, sans-serif; display: grid; gap: 0.6rem; }
        .row { display: flex; gap: 0.5rem; flex-wrap: wrap; }
        button { padding: 0.45rem 0.75rem; border-radius: 6px; border: 1px solid #475569; background: #1e293b; color: #f8fafc; cursor: pointer; }
        button.active { border-color: #38bdf8; background: #1e3a8a; }
        .muted { color: #94a3b8; font-size: 0.85rem; }
      </style>
      <div class="box">
        <strong>Remote Cast &amp; Companion Sessions</strong>
        ${
          !st.supported
            ? '<div class="muted">Remote casting is not supported by the active backend adapter.</div>'
            : `<div class="row">${(st.sessions || [])
                .map((s) => `<button type="button" class="${s.id === st.selectedSessionId ? 'active' : ''}" data-session="${escapeHtml(s.id)}">${escapeHtml(s.deviceName)}${s.nowPlaying ? ` [Playing: ${escapeHtml(s.nowPlaying)}]` : ''}</button>`)
                .join('')}</div>${
                st.selectedSessionId
                  ? `<div class="row">
                      <button type="button" data-cmd="Play">Remote Play</button>
                      <button type="button" data-cmd="Pause">Remote Pause</button>
                      <button type="button" data-cmd="Stop">Remote Stop</button>
                    </div>`
                  : ''
              }`
        }
      </div>
    `;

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
