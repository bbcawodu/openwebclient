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
        .stack { display: flex; flex-direction: column; gap: 0.4rem; font-family: system-ui, sans-serif; }
        .toast {
          background: #1e293b; border-left: 4px solid #38bdf8; color: #f8fafc;
          padding: 0.55rem 0.75rem; border-radius: 6px; font-size: 0.85rem;
          display: flex; justify-content: space-between; align-items: center;
        }
        button { background: transparent; border: none; color: #94a3b8; cursor: pointer; }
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
