import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';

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

    root.innerHTML = `
      <style>
        .stack { display: flex; flex-direction: column; gap: 0.45rem; font-family: var(--sbc-font-sans, system-ui, sans-serif); }
        .toast {
          background: var(--sbc-surface-alt, #241447); border-inline-start: 4px solid var(--sbc-primary, #ffd447);
          border-top: 1px solid var(--sbc-border, rgba(255,212,71,0.22));
          color: var(--sbc-text, #fff9ec); padding: 0.62rem 0.9rem; border-radius: var(--sbc-radius-sm, 8px);
          font-size: 0.86rem; display: flex; justify-content: space-between; align-items: center;
          box-shadow: var(--sbc-card-shadow, 0 10px 24px rgba(7,2,20,0.5));
        }
        button { background: transparent; border: none; color: var(--sbc-primary, #ffd447); font-weight: 700; cursor: pointer; }
      </style>
      <div class="stack" role="status" aria-live="polite">
        ${list
          .map(
            (n) =>
              `<div class="toast"><span>${escapeHtml(n.message)}</span><button type="button" data-id="${escapeHtml(n.id)}">Dismiss</button></div>`,
          )
          .join('')}
      </div>
    `;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-dismiss-notification', {
          id: btn.getAttribute('data-id'),
        });
      });
    });
  }
}
