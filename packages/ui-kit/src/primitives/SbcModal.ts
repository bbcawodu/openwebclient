import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';

export class SbcModal extends BaseElement {
  static get observedAttributes(): string[] {
    return ['open', 'heading', 'body', 'confirm-label', 'cancel-label'];
  }

  connectedCallback(): void {
    this.render();
  }

  attributeChangedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    if (!this.hasAttribute('open')) {
      root.innerHTML = '';
      return;
    }

    const heading = this.getAttribute('heading') || 'Confirm Action';
    const body = this.getAttribute('body') || '';
    const confirmLabel = this.getAttribute('confirm-label') || 'Confirm';
    const cancelLabel = this.getAttribute('cancel-label') || 'Cancel';

    root.innerHTML = `
      <style>
        .backdrop {
          position: fixed; inset: 0; background: rgba(2, 6, 23, 0.78);
          display: flex; align-items: center; justify-content: center; z-index: 999;
        }
        .dialog {
          background: var(--sbc-surface, #111827); border: 1px solid #334155;
          border-radius: 10px; max-width: 440px; width: 92%; padding: 1.25rem;
          color: var(--sbc-text, #f8fafc); font-family: system-ui, sans-serif;
        }
        h3 { margin: 0 0 0.5rem; font-size: 1.1rem; }
        p { margin: 0 0 1rem; color: #cbd5e1; font-size: 0.92rem; }
        .actions { display: flex; gap: 0.65rem; justify-content: flex-end; }
        button {
          padding: 0.5rem 0.9rem; border-radius: 6px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600;
        }
        button.confirm { background: #2563eb; border-color: #3b82f6; }
      </style>
      <div class="backdrop" role="dialog" aria-modal="true">
        <div class="dialog">
          <h3>${escapeHtml(heading)}</h3>
          <p>${escapeHtml(body)}</p>
          <div class="actions">
            <button type="button" data-action="cancel">${escapeHtml(cancelLabel)}</button>
            <button type="button" class="confirm" data-action="confirm">${escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-modal-action', {
          action: btn.getAttribute('data-action'),
        });
      });
    });
  }
}
