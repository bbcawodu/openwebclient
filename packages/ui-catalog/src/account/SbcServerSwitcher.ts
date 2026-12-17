import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SERVER_SWITCHER_STYLES } from './serverSwitcherStyles.ts';

/** Persisted media server connection record displayed by `SbcServerSwitcher`. */
export interface SavedServerRecord {
  id: string;
  name: string;
  url: string;
  flavor?: 'jellyfin' | 'ott';
  version?: string;
}

/** Active QuickConnect 6-digit pairing session displayed inside `SbcServerSwitcher`. */
export interface QuickConnectUiState {
  code: string;
  secret: string;
  authenticated?: boolean;
}

export class SbcServerSwitcher extends BaseElement {
  private _servers: ReadonlyArray<SavedServerRecord> = [];
  private _activeId: string | null = null;
  private _quickConnect: QuickConnectUiState | null = null;
  private _statusMessage = '';

  set servers(list: ReadonlyArray<SavedServerRecord> | null | undefined) {
    this._servers = Array.isArray(list) ? list : [];
    this.render();
  }

  set activeServerId(id: string | null | undefined) {
    this._activeId = id ?? null;
    this.render();
  }

  set quickConnectState(state: QuickConnectUiState | null | undefined) {
    this._quickConnect = state ?? null;
    this.render();
  }

  set statusMessage(msg: string | null | undefined) {
    this._statusMessage = msg ?? '';
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const activeServer = this._servers.find((s) => s.id === this._activeId) ?? this._servers[0] ?? null;

    root.innerHTML = `
      <style>${SERVER_SWITCHER_STYLES}</style>
      <section class="box" aria-label="${escapeHtml(tComponent('servers.title', 'Connect Jellyfin Media Server'))}">
        <div class="section">
          <h3>Connected Jellyfin Servers (${this._servers.length})</h3>
          ${this._servers
            .map(
              (s) => `<div class="row">
                <div>
                  <strong>${escapeHtml(s.name)}</strong>${s.id === this._activeId ? ' · Active' : ''}
                  <div class="muted">${escapeHtml(s.url)}${s.version ? ` · v${escapeHtml(s.version)}` : ''}</div>
                </div>
                <div class="btn-row">
                  <button type="button" class="primary" data-connect="${escapeHtml(s.id)}">Connect</button>
                  <button type="button" class="danger" data-remove="${escapeHtml(s.id)}">Remove</button>
                </div>
              </div>`,
            )
            .join('') || '<div class="muted">No saved Jellyfin servers yet. Add your personal anime server URL below.</div>'}
          <form id="add-server-form">
            <input name="serverUrl" type="url" placeholder="https://jellyfin.myhome.arpa:8096" required />
            <button type="submit" class="primary">Add &amp; Ping Server</button>
          </form>
        </div>

        <div class="section">
          <h3>Sign In to ${escapeHtml(activeServer?.name ?? 'Jellyfin Server')}</h3>
          <form id="password-auth-form">
            <input name="username" type="text" placeholder="Username" required />
            <input name="password" type="password" placeholder="Password (optional)" />
            <button type="submit" class="primary">Sign In</button>
          </form>
          <div class="btn-row">
            <button type="button" id="btn-qc-start">Start QuickConnect (6-Digit Code)</button>
            ${this._quickConnect ? `<button type="button" class="primary" id="btn-qc-poll">Verify QuickConnect</button>` : ''}
            <button type="button" id="btn-demo-mode">Use Built-In Open Catalog</button>
          </div>
          ${this._quickConnect ? `<div class="qc-code" aria-label="QuickConnect Code">${escapeHtml(this._quickConnect.code)}</div><div class="muted">Approve this code in Jellyfin Dashboard → Quick Connect, then click Verify QuickConnect.</div>` : ''}
        </div>

        ${this._statusMessage ? `<div class="status">${escapeHtml(this._statusMessage)}</div>` : ''}
      </section>
    `;

    this.bindEvents(root, activeServer?.url ?? '');
  }

  private bindEvents(root: ShadowRoot, activeUrl: string): void {
    root.querySelectorAll('button[data-connect]').forEach((b) =>
      b.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-server-action', { action: 'connect', serverId: b.getAttribute('data-connect') });
      }),
    );

    root.querySelectorAll('button[data-remove]').forEach((b) =>
      b.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-server-action', { action: 'remove', serverId: b.getAttribute('data-remove') });
      }),
    );

    root.querySelector('#add-server-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const url = (root.querySelector('input[name="serverUrl"]') as HTMLInputElement | null)?.value?.trim() || '';
      if (url) emitComponentEvent(this, 'sbc-server-action', { action: 'add', url });
    });

    root.querySelector('#password-auth-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const username = (root.querySelector('input[name="username"]') as HTMLInputElement | null)?.value?.trim() || '';
      const password = (root.querySelector('input[name="password"]') as HTMLInputElement | null)?.value || '';
      if (username) {
        emitComponentEvent(this, 'sbc-server-auth', { mode: 'password', serverUrl: activeUrl, username, password });
      }
    });

    root.querySelector('#btn-qc-start')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-server-auth', { mode: 'quick-connect-start', serverUrl: activeUrl });
    });

    root.querySelector('#btn-qc-poll')?.addEventListener('click', () => {
      if (this._quickConnect) {
        emitComponentEvent(this, 'sbc-server-auth', {
          mode: 'quick-connect-poll',
          serverUrl: activeUrl,
          secret: this._quickConnect.secret,
        });
      }
    });

    root.querySelector('#btn-demo-mode')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-server-action', { action: 'demo-mode' });
    });
  }
}
