import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_DESIGN_TOKENS } from '@openwebclient/ui-kit/tokens';

export type AdminConsoleTab = 'overview' | 'users' | 'streams' | 'transcoding' | 'plugins' | 'tasks' | 'apikeys' | 'logs';

/** Aggregated server health, user, stream, transcoding, plugin, task, and log snapshot. */
export interface ServerAdminConsoleState {
  serverName?: string;
  version?: string;
  users?: ReadonlyArray<{ id: string; name: string; isAdmin?: boolean; disabled?: boolean }>;
  activeStreams?: ReadonlyArray<{ sessionId: string; userName: string; title: string; playMethod: string }>;
  hwAcceleration?: 'none' | 'vaapi' | 'nvenc' | 'qsv' | 'videotoolbox';
  plugins?: ReadonlyArray<{ id: string; name: string; version: string; installed?: boolean }>;
  scheduledTasks?: ReadonlyArray<{ id: string; name: string; state: string }>;
  apiKeys?: ReadonlyArray<{ appName: string; tokenPreview: string }>;
  logs?: ReadonlyArray<string>;
}

const TABS: ReadonlyArray<AdminConsoleTab> = ['overview', 'users', 'streams', 'transcoding', 'plugins', 'tasks', 'apikeys', 'logs'];

export class SbcServerAdminConsole extends BaseElement {
  private _state: ServerAdminConsoleState = {};
  private _tab: AdminConsoleTab = 'overview';

  set adminState(val: ServerAdminConsoleState | null | undefined) {
    this._state = val ?? {};
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  private renderTabBody(st: ServerAdminConsoleState): string {
    if (this._tab === 'users') {
      const list = (st.users ?? [])
        .map((u) => `<div class="row"><span>${escapeHtml(u.name)}${u.isAdmin ? ' (Admin)' : ''}</span><button type="button" data-op="toggle-user" data-id="${escapeHtml(u.id)}">${u.disabled ? 'Enable' : 'Disable'}</button></div>`)
        .join('');
      return `${list || '<div class="muted">No users loaded.</div>'}<button type="button" data-op="create-user">Add User</button>`;
    }

    if (this._tab === 'streams') {
      return (st.activeStreams ?? [])
        .map((s) => `<div class="row"><span>${escapeHtml(s.userName)} · ${escapeHtml(s.title)} (${escapeHtml(s.playMethod)})</span><button type="button" class="danger" data-op="stop-stream" data-id="${escapeHtml(s.sessionId)}">Stop</button></div>`)
        .join('') || '<div class="muted">No active streams.</div>';
    }

    if (this._tab === 'transcoding') {
      const modes = ['none', 'vaapi', 'nvenc', 'qsv', 'videotoolbox'];
      return `<label>Hardware Acceleration: <select id="hw-accel">${modes.map((m) => `<option value="${m}" ${m === (st.hwAcceleration || 'none') ? 'selected' : ''}>${m.toUpperCase()}</option>`).join('')}</select></label>`;
    }

    if (this._tab === 'plugins') {
      return (st.plugins ?? [])
        .map((p) => `<div class="row"><span>${escapeHtml(p.name)} v${escapeHtml(p.version)}</span><button type="button" data-op="${p.installed ? 'uninstall-plugin' : 'install-plugin'}" data-id="${escapeHtml(p.id)}">${p.installed ? 'Uninstall' : 'Install'}</button></div>`)
        .join('') || '<div class="muted">No plugins in catalog.</div>';
    }

    if (this._tab === 'tasks') {
      return (st.scheduledTasks ?? [])
        .map((t) => `<div class="row"><span>${escapeHtml(t.name)} (${escapeHtml(t.state)})</span><button type="button" data-op="run-task" data-id="${escapeHtml(t.id)}">Run Now</button></div>`)
        .join('') || '<div class="muted">No scheduled tasks.</div>';
    }

    if (this._tab === 'apikeys') {
      const rows = (st.apiKeys ?? []).map((k) => `<div class="row"><span>${escapeHtml(k.appName)} · <code>${escapeHtml(k.tokenPreview)}</code></span><button type="button" class="danger" data-op="revoke-key" data-id="${escapeHtml(k.appName)}">Revoke</button></div>`).join('');
      return `${rows || '<div class="muted">No API keys.</div>'}<button type="button" data-op="create-key">Generate API Key</button>`;
    }

    if (this._tab === 'logs') {
      return `<pre class="logs">${escapeHtml((st.logs ?? ['No log entries']).join('\n'))}</pre>`;
    }

    return `<div><strong>${escapeHtml(st.serverName || 'OpenClient Server')}</strong> · Version <code>${escapeHtml(st.version || '10.10.0')}</code></div>
      <div class="row"><button type="button" data-op="refresh-library">Scan All Libraries</button><button type="button" data-op="restart-server">Restart Server</button></div>`;
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    root.innerHTML = `
      <style>
        .console { background:${SBC_DESIGN_TOKENS.surface}; border:1px solid ${SBC_DESIGN_TOKENS.border}; border-radius:${SBC_DESIGN_TOKENS.radiusMd}; padding:1rem; color:${SBC_DESIGN_TOKENS.text}; font-family:${SBC_DESIGN_TOKENS.fontSans}; display:grid; gap:0.75rem; }
        .tabs, .row { display:flex; gap:0.45rem; flex-wrap:wrap; align-items:center; justify-content:space-between; }
        .tabs { justify-content:flex-start; }
        .muted { color:${SBC_DESIGN_TOKENS.textMuted}; font-size:0.82rem; }
        .logs { background:${SBC_DESIGN_TOKENS.surfaceDeep}; padding:0.75rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; font-family:${SBC_DESIGN_TOKENS.fontMono}; font-size:0.74rem; max-height:200px; overflow:auto; margin:0; }
        button { padding:0.38rem 0.72rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; border:1px solid ${SBC_DESIGN_TOKENS.borderStrong}; background:${SBC_DESIGN_TOKENS.surfaceAlt}; color:${SBC_DESIGN_TOKENS.text}; cursor:pointer; font-weight:600; font-size:0.8rem; }
        button.active { background:${SBC_DESIGN_TOKENS.primary}; border-color:${SBC_DESIGN_TOKENS.accent}; }
        button.danger { background:${SBC_DESIGN_TOKENS.danger}; border-color:${SBC_DESIGN_TOKENS.danger}; }
      </style>
      <section class="console" aria-label="${escapeHtml(tComponent('admin.console', 'Server Administration Dashboard'))}">
        <div class="tabs">${TABS.map((t) => `<button type="button" class="${t === this._tab ? 'active' : ''}" data-tab="${t}">${t.toUpperCase()}</button>`).join('')}</div>
        <div style="display:grid;gap:0.5rem;">${this.renderTabBody(this._state)}</div>
      </section>
    `;

    root.querySelectorAll('button[data-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        this._tab = (b.getAttribute('data-tab') as AdminConsoleTab) || 'overview';
        this.render();
      }),
    );
    root.querySelectorAll('button[data-op]').forEach((b) =>
      b.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-admin-console-action', {
          action: b.getAttribute('data-op'),
          id: b.getAttribute('data-id') || undefined,
          tab: this._tab,
        });
      }),
    );
    root.querySelector('#hw-accel')?.addEventListener('change', (e) => {
      const value = (e.target as HTMLSelectElement | null)?.value || 'none';
      emitComponentEvent(this, 'sbc-admin-console-action', { action: 'set-hw-accel', value, tab: 'transcoding' });
    });
  }
}
