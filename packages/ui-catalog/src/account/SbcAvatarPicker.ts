import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { PROFILE_AVATARS, type ProfileAvatarAsset } from './profileAssets.ts';

export class SbcAvatarPicker extends BaseElement {
  private _avatars: ReadonlyArray<ProfileAvatarAsset> = PROFILE_AVATARS;
  private _selectedId = PROFILE_AVATARS[0]?.id || 'avatar-orbit';

  set avatars(list: ReadonlyArray<ProfileAvatarAsset> | null | undefined) {
    this._avatars = Array.isArray(list) && list.length > 0 ? list : PROFILE_AVATARS;
    this.render();
  }

  set selectedId(id: string | null | undefined) {
    if (id) this._selectedId = id;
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
        .chips { display: flex; gap: 0.5rem; flex-wrap: wrap; font-family: system-ui, sans-serif; }
        button { padding: 0.45rem 0.85rem; border-radius: 6px; border: none; color: #fff; font-weight: 600; cursor: pointer; }
        button.active { outline: 2px solid #38bdf8; outline-offset: 2px; }
      </style>
      <div class="chips" role="radiogroup" aria-label="Select Profile Avatar">
        ${this._avatars
          .map(
            (a) =>
              `<button type="button" class="${a.id === this._selectedId ? 'active' : ''}" data-avatar="${escapeHtml(a.id)}" style="background:${a.color};">${escapeHtml(a.label)}</button>`,
          )
          .join('')}
      </div>
    `;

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
