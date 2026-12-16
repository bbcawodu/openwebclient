import type { ProfileRecord } from '@openwebclient/backend-contract/types';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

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

    root.innerHTML = `
      <style>
        .wrap { display: grid; gap: 1rem; font-family: system-ui, sans-serif; color: #f8fafc; }
        .grid { display: flex; gap: 0.75rem; flex-wrap: wrap; }
        .card {
          background: #0f172a; border: 2px solid #334155; border-radius: 10px;
          padding: 0.85rem; min-width: 170px; display: grid; gap: 0.4rem;
        }
        .card.active { border-color: #38bdf8; }
        .form {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1rem; display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center;
        }
        input, select {
          background: #1e293b; color: #f8fafc; border: 1px solid #475569;
          border-radius: 6px; padding: 0.45rem 0.65rem;
        }
        button {
          padding: 0.45rem 0.8rem; border-radius: 6px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600;
        }
        button.primary { background: #2563eb; border-color: #3b82f6; }
        button.danger { background: #7f1d1d; border-color: #dc2626; }
      </style>
      <div class="wrap">
        <div class="grid">
          ${profiles
            .map(
              (p) => `
                <div class="card ${p.id === this._activeId ? 'active' : ''}">
                  <strong>${escapeHtml(p.name)}</strong>
                  <span style="color:#94a3b8;font-size:0.8rem;">${escapeHtml(p.maturity || 'Standard')}</span>
                  <div style="display:flex;gap:0.4rem;margin-top:0.35rem;">
                    <button type="button" class="primary" data-action="select" data-id="${escapeHtml(p.id)}">Use</button>
                    <button type="button" class="danger" data-action="remove" data-id="${escapeHtml(p.id)}">Remove</button>
                  </div>
                </div>
              `,
            )
            .join('')}
        </div>

        <form class="form" data-form="create">
          <input name="name" placeholder="New profile name" required />
          <select name="maturity">
            <option value="All Ratings">All Ratings</option>
            <option value="PG & Under">PG &amp; Under</option>
            <option value="Kids Only">Kids Only</option>
          </select>
          <select name="theme">
            <option value="slate">Slate Theme</option>
            <option value="midnight">Midnight Theme</option>
            <option value="forest">Forest Theme</option>
          </select>
          <button type="submit" class="primary">Create Profile</button>
        </form>

        <form class="form" data-form="pin">
          <input name="pin" type="password" maxlength="4" pattern="[0-9]{4}" placeholder="4-digit Maturity PIN" ${this._pinLocked ? 'disabled' : ''} />
          <button type="submit" ${this._pinLocked ? 'disabled' : ''}>${this._pinLocked ? 'PIN Locked' : 'Verify Maturity PIN'}</button>
        </form>
      </div>
    `;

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
