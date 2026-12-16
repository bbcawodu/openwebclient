import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_DESIGN_TOKENS } from '@openwebclient/ui-kit/tokens';

/** Persisted media server connection record displayed by `SbcServerSwitcher`. */
export interface SavedServerRecord {
  id: string;
  name: string;
  url: string;
  flavor?: 'jellyfin' | 'ott';
  version?: string;
}

export class SbcServerSwitcher extends BaseElement {
  private _servers: ReadonlyArray<SavedServerRecord> = [];
  private _activeId: string | null = null;

  set servers(list: ReadonlyArray<SavedServerRecord> | null | undefined) {
    this._servers = Array.isArray(list) ? list : [];
    this.render();
  }

  set activeServerId(id: string | null | undefined) {
    this._activeId = id ?? null;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    root.innerHTML = `
      <style>
        .box { background:${SBC_DESIGN_TOKENS.surface}; border:1px solid ${SBC_DESIGN_TOKENS.border}; border-radius:${SBC_DESIGN_TOKENS.radiusMd}; padding:1rem; max-width:520px; color:${SBC_DESIGN_TOKENS.text}; font-family:${SBC_DESIGN_TOKENS.fontSans}; display:grid; gap:0.75rem; }
        .row { display:flex; justify-content:space-between; align-items:center; gap:0.5rem; background:${SBC_DESIGN_TOKENS.surfaceAlt}; padding:0.55rem 0.75rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; }
        .muted { color:${SBC_DESIGN_TOKENS.textMuted}; font-size:0.78rem; }
        form { display:flex; gap:0.5rem; flex-wrap:wrap; }
        input { flex:1; min-width:180px; padding:0.45rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; border:1px solid ${SBC_DESIGN_TOKENS.borderStrong}; background:${SBC_DESIGN_TOKENS.surfaceDeep}; color:${SBC_DESIGN_TOKENS.text}; }
        button { padding:0.4rem 0.75rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; border:none; background:${SBC_DESIGN_TOKENS.primary}; color:#fff; font-weight:600; cursor:pointer; }
        button.danger { background:${SBC_DESIGN_TOKENS.danger}; }
      </style>
      <section class="box" aria-label="${escapeHtml(tComponent('servers.title', 'Saved Media Servers'))}">
        <strong>Connected Servers (${this._servers.length})</strong>
        ${this._servers
          .map(
            (s) => `<div class="row">
              <div><strong>${escapeHtml(s.name)}</strong>${s.id === this._activeId ? ' (Active)' : ''}<div class="muted">${escapeHtml(s.url)}</div></div>
              <div style="display:flex;gap:0.4rem;">
                <button type="button" data-connect="${escapeHtml(s.id)}">Connect</button>
                <button type="button" class="danger" data-remove="${escapeHtml(s.id)}">Remove</button>
              </div>
            </div>`,
          )
          .join('') || '<div class="muted">No saved servers yet.</div>'}
        <form>
          <input name="serverUrl" type="url" placeholder="https://jellyfin.home.arpa:8096" required />
          <button type="submit">Add Server</button>
        </form>
      </section>
    `;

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
    root.querySelector('form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const url = (root.querySelector('input[name="serverUrl"]') as HTMLInputElement | null)?.value?.trim() || '';
      if (url) emitComponentEvent(this, 'sbc-server-action', { action: 'add', url });
    });
  }
}
