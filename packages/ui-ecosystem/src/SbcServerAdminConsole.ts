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

    const t = SBC_DESIGN_TOKENS;
    root.innerHTML = `<style>.console{background:${t.surface};border:1px solid ${t.border};border-radius:${t.radiusMd};padding:1rem;color:${t.text};font-family:${t.fontSans};display:grid;gap:.75rem}.tabs,.row{display:flex;gap:.45rem;flex-wrap:wrap;align-items:center;justify-content:space-between}.tabs{justify-content:flex-start}.muted{color:${t.textMuted};font-size:.82rem}.logs{background:${t.surfaceDeep};padding:.75rem;border-radius:${t.radiusSm};font-family:${t.fontMono};font-size:.74rem;max-height:200px;overflow:auto;margin:0}button{padding:.38rem .72rem;border-radius:${t.radiusSm};border:1px solid ${t.borderStrong};background:${t.surfaceAlt};color:${t.text};cursor:pointer;font-weight:600;font-size:.8rem}button.active{background:${t.primary};border-color:${t.accent}}button.danger{background:${t.danger};border-color:${t.danger}}</style><section class="console" aria-label="${escapeHtml(tComponent('admin.console', 'Server Administration Dashboard'))}"><div class="tabs">${TABS.map((tab) => `<button type="button" class="${tab === this._tab ? 'active' : ''}" data-tab="${tab}">${tab.toUpperCase()}</button>`).join('')}</div><div style="display:grid;gap:.5rem">${this.renderTabBody(this._state)}</div></section>`;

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
