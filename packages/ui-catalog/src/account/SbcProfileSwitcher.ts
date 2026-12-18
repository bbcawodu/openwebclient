import type { ProfileRecord } from '@openwebclient/backend-contract/types';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

const DEFAULT_PROFILES: ReadonlyArray<ProfileRecord> = Object.freeze([
  { id: 'p-1', name: 'Primary', maturity: 'All Ages + Mature' },
  { id: 'p-2', name: 'Kids', maturity: 'PG Only' },
]);

export class SbcProfileSwitcher extends BaseElement {
  private _profiles: ReadonlyArray<ProfileRecord> | null = null;

  set profiles(list: ReadonlyArray<ProfileRecord> | null | undefined) { this._profiles = Array.isArray(list) ? list : []; this.render(); }
  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const profiles = this._profiles || DEFAULT_PROFILES;

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.grid{display:flex;gap:.85rem;flex-wrap:wrap;font-family:var(--sbc-font-sans,system-ui,sans-serif)}
button{background:var(--sbc-surface);border:1px solid var(--sbc-border-strong);border-radius:12px;padding:1rem 1.25rem;color:var(--sbc-text);cursor:pointer;min-width:155px;text-align:start}
@media (hover:hover){button:hover{background:var(--sbc-surface-alt);border-color:var(--sbc-border-hover, rgba(255,255,255,.32));transform:translateY(-2px)}}
.name{font-weight:700;margin-bottom:.25rem;color:var(--sbc-text)}
.sub{font-size:.78rem;color:var(--sbc-text-muted)}
</style><div class="grid">${profiles.map((p) => `<button type="button" data-id="${escapeHtml(p.id)}"><div class="name">${escapeHtml(p.name)}</div><div class="sub">${escapeHtml(p.maturity || 'Standard')}</div></button>`).join('')}</div>`;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-profile-select', { profileId: btn.getAttribute('data-id') });
      });
    });
  }
}
