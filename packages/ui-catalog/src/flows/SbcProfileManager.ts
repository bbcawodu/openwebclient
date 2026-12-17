import type { ProfileRecord } from '@openwebclient/backend-contract/types';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

export class SbcProfileManager extends BaseElement {
  private _profiles: ReadonlyArray<ProfileRecord> = [];
  private _activeId: string | null = null;
  private _pinAttempts = 0;
  private _pinLocked = false;

  set profiles(list: ReadonlyArray<ProfileRecord> | null | undefined) {
    this._profiles = Array.isArray(list) ? list : [];
    this.render();
  }

  set activeProfileId(id: string | null | undefined) {
    this._activeId = id || null;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const profiles = this._profiles || [];

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.wrap{display:grid;gap:1rem;font-family:var(--sbc-font-sans);color:var(--sbc-text)}
.grid{display:flex;gap:.75rem;flex-wrap:wrap}
.card,.form{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:.9rem}
.card{min-width:170px;display:grid;gap:.4rem}.card.active{border-color:var(--sbc-primary)}
.form{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}
input,select,button{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:8px;padding:.45rem .7rem}
button{cursor:pointer;font-weight:700}button.primary{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);border-color:transparent}
button.danger{background:rgba(229,9,20,.2);border-color:var(--sbc-danger,#e50914);color:#fecaca}
.muted{color:var(--sbc-text-muted);font-size:.8rem}.row{display:flex;gap:.4rem;margin-top:.35rem}
</style><div class="wrap"><div class="grid">${profiles.map((p) => `<div class="card ${p.id === this._activeId ? 'active' : ''}"><strong>${escapeHtml(p.name)}</strong><span class="muted">${escapeHtml(p.maturity || 'Standard')}</span><div class="row"><button type="button" class="primary" data-action="select" data-id="${escapeHtml(p.id)}">Use</button><button type="button" class="danger" data-action="remove" data-id="${escapeHtml(p.id)}">Remove</button></div></div>`).join('')}</div><form class="form" data-form="create"><input name="name" placeholder="New profile name" required /><select name="maturity"><option value="All Ratings">All Ratings</option><option value="PG & Under">PG &amp; Under</option><option value="Kids Only">Kids Only</option></select><select name="theme"><option value="slate">Slate Theme</option><option value="midnight">Midnight Theme</option><option value="forest">Forest Theme</option></select><button type="submit" class="primary">Create Profile</button></form><form class="form" data-form="pin"><input name="pin" type="password" maxlength="4" pattern="[0-9]{4}" placeholder="4-digit Maturity PIN" ${this._pinLocked ? 'disabled' : ''} /><button type="submit" ${this._pinLocked ? 'disabled' : ''}>${this._pinLocked ? 'PIN Locked' : 'Verify Maturity PIN'}</button></form></div>`;

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-profile-manage', {
          action: btn.getAttribute('data-action'),
          profileId: btn.getAttribute('data-id'),
        });
      });
    });

    root.querySelector('form[data-form="create"]')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      emitComponentEvent(this, 'sbc-profile-manage', {
        action: 'create',
        profile: {
          name: String(fd.get('name') || '').trim(),
          maturity: String(fd.get('maturity') || 'All Ratings'),
          theme: String(fd.get('theme') || 'slate'),
        },
      });
    });

    root.querySelector('form[data-form="pin"]')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const valid = String(fd.get('pin') || '') === (this.getAttribute('expected-pin') || '1234');

      this._pinAttempts = valid ? 0 : this._pinAttempts + 1;
      if (this._pinAttempts >= 3) this._pinLocked = true;

      emitComponentEvent(this, 'sbc-pin-verify', {
        valid,
        attempts: this._pinAttempts,
        locked: this._pinLocked,
      });
      this.render();
    });
  }
}
