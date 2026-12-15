import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

export class SbcConfirmDialog extends BaseElement {
  static get observedAttributes(): string[] {
    return ['prompt', 'confirm-label', 'cancel-label', 'tone'];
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
    const prompt = this.getAttribute('prompt') || 'Are you sure you want to continue?';
    const confirmLabel = this.getAttribute('confirm-label') || 'Confirm';
    const cancelLabel = this.getAttribute('cancel-label') || 'Cancel';
    const confirmBg = this.getAttribute('tone') === 'danger' ? '#dc2626' : '#2563eb';

    root.innerHTML = `
      <style>
        .dialog {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1rem; color: #f8fafc; font-family: system-ui, sans-serif; display: grid; gap: 0.7rem;
        }
        p { margin: 0; font-size: 0.9rem; color: #e2e8f0; }
        .actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
        button { padding: 0.45rem 0.85rem; border-radius: 6px; border: none; font-weight: 600; cursor: pointer; }
        .confirm { background: ${confirmBg}; color: #fff; }
        .cancel { background: #334155; color: #f8fafc; }
      </style>
      <div class="dialog" role="alertdialog" aria-label="${escapeHtml(prompt)}">
        <p>${escapeHtml(prompt)}</p>
        <div class="actions">
          <button type="button" class="confirm" data-action="confirm">${escapeHtml(confirmLabel)}</button>
          <button type="button" class="cancel" data-action="cancel">${escapeHtml(cancelLabel)}</button>
        </div>
      </div>
    `;

    root.querySelector('button[data-action="confirm"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-confirm', { prompt });
    });
    root.querySelector('button[data-action="cancel"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-cancel', { prompt });
    });
  }
}
