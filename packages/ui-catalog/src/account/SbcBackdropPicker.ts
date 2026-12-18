import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';
import { PROFILE_BACKDROPS, type ProfileBackdropAsset } from './profileAssets.ts';

export class SbcBackdropPicker extends BaseElement {
  private _backdrops: ReadonlyArray<ProfileBackdropAsset> = PROFILE_BACKDROPS;
  private _selectedId = PROFILE_BACKDROPS[0]?.id || 'bg-midnight';

  set backdrops(list: ReadonlyArray<ProfileBackdropAsset> | null | undefined) { this._backdrops = Array.isArray(list) && list.length > 0 ? list : PROFILE_BACKDROPS; this.render(); }
  set selectedId(id: string | null | undefined) { if (id) this._selectedId = id; this.render(); }
  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.chips{display:flex;gap:.5rem;flex-wrap:wrap;font-family:var(--sbc-font-sans,system-ui,sans-serif)}
button{padding:.45rem .85rem;border-radius:8px;border:1px solid var(--sbc-border-strong, rgba(255,255,255,.16));color:#fff;font-weight:700;cursor:pointer}
button.active{outline:2px solid var(--sbc-border-accent,#fff);outline-offset:2px}
</style><div class="chips" role="radiogroup" aria-label="Select Profile Backdrop">${this._backdrops.map((b) => `<button type="button" role="radio" aria-checked="${b.id === this._selectedId ? 'true' : 'false'}" class="${b.id === this._selectedId ? 'active' : ''}" data-backdrop="${escapeHtml(b.id)}" style="background:${escapeHtml(b.gradient)};">${escapeHtml(b.label)}</button>`).join('')}</div>`;

    root.querySelectorAll('button[data-backdrop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const backdropId = btn.getAttribute('data-backdrop') || this._selectedId;
        this._selectedId = backdropId;
        this.render();
        emitComponentEvent(this, 'sbc-backdrop-select', { backdropId });
      });
    });
  }
}
