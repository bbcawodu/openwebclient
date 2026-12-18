import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';
import { PROFILE_AVATARS, type ProfileAvatarAsset } from './profileAssets.ts';

export class SbcAvatarPicker extends BaseElement {
  private _avatars: ReadonlyArray<ProfileAvatarAsset> = PROFILE_AVATARS;
  private _selectedId = PROFILE_AVATARS[0]?.id || 'avatar-orbit';

  set avatars(list: ReadonlyArray<ProfileAvatarAsset> | null | undefined) { this._avatars = Array.isArray(list) && list.length > 0 ? list : PROFILE_AVATARS; this.render(); }
  set selectedId(id: string | null | undefined) { if (id) this._selectedId = id; this.render(); }
  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.chips{display:flex;gap:.5rem;flex-wrap:wrap;font-family:var(--sbc-font-sans,system-ui,sans-serif)}
button{padding:.45rem .85rem;border-radius:8px;border:1px solid var(--sbc-border-strong, rgba(255,255,255,.16));color:#fff;font-weight:700;cursor:pointer}
button.active{outline:2px solid var(--sbc-border-accent,#fff);outline-offset:2px}
</style><div class="chips" role="radiogroup" aria-label="Select Profile Avatar">${this._avatars.map((a) => `<button type="button" role="radio" aria-checked="${a.id === this._selectedId ? 'true' : 'false'}" class="${a.id === this._selectedId ? 'active' : ''}" data-avatar="${escapeHtml(a.id)}" style="background:${escapeHtml(a.color)};">${escapeHtml(a.label)}</button>`).join('')}</div>`;

    root.querySelectorAll('button[data-avatar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const avatarId = btn.getAttribute('data-avatar') || this._selectedId;
        this._selectedId = avatarId;
        this.render();
        emitComponentEvent(this, 'sbc-avatar-select', { avatarId });
      });
    });
  }
}
