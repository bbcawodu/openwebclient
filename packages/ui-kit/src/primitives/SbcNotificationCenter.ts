import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';
import { SBC_INTERACTIVE_CSS } from '../tokens.ts';

/** Dismissible toast notification entry displayed by `SbcNotificationCenter`. */
export interface NotificationItem {
  id: string;
  message?: string;
}

export class SbcNotificationCenter extends BaseElement {
  private _list: ReadonlyArray<NotificationItem> = [];

  set notifications(list: ReadonlyArray<NotificationItem> | null | undefined) {
    this._list = Array.isArray(list) ? list : [];
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const list = this._list || [];

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
@keyframes tIn{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}
.stack{display:flex;flex-direction:column;gap:.45rem;font-family:var(--sbc-font-sans,system-ui,sans-serif)}
.toast{background:var(--sbc-surface-glass,rgba(20,22,29,.92));backdrop-filter:blur(18px) saturate(140%);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.14));border-inline-start:3px solid var(--sbc-primary,#e50914);color:var(--sbc-text,#f5f7fa);padding:.62rem .88rem;border-radius:var(--sbc-radius-md,10px);font-size:.84rem;display:flex;justify-content:space-between;align-items:center;gap:.8rem;box-shadow:var(--sbc-card-shadow,0 14px 34px rgba(0,0,0,.62));animation:tIn 180ms var(--sbc-ease-spring,ease)}
button{background:var(--sbc-tint-subtle, rgba(255,255,255,.06));border:1px solid var(--sbc-border,rgba(255,255,255,.1));border-radius:6px;padding:.24rem .55rem;color:var(--sbc-text-secondary,#cbd2dc);font:600 .74rem/1.2 inherit;cursor:pointer}
button:hover{background:var(--sbc-tint-hover, rgba(255,255,255,.14));color:#fff}
</style><div class="stack" role="status" aria-live="polite">${list.map((n) => `<div class="toast"><span>${escapeHtml(n.message)}</span><button type="button" data-id="${escapeHtml(n.id)}">Dismiss</button></div>`).join('')}</div>`;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-dismiss-notification', {
          id: btn.getAttribute('data-id'),
        });
      });
    });
  }
}
