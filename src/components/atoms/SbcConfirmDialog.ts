import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '../domUtils.ts';
import { SBC_DESIGN_TOKENS } from '../tokens.ts';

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
    const prompt = this.getAttribute('prompt') || tComponent('confirm.prompt', 'Are you sure you want to continue?');
    const confirmLabel = this.getAttribute('confirm-label') || tComponent('confirm.ok', 'Confirm');
    const cancelLabel = this.getAttribute('cancel-label') || tComponent('confirm.cancel', 'Cancel');
    const confirmBg = this.getAttribute('tone') === 'danger' ? SBC_DESIGN_TOKENS.danger : SBC_DESIGN_TOKENS.primary;

    root.innerHTML = `
      <style>
        .dialog {
          background: ${SBC_DESIGN_TOKENS.surface}; border: 1px solid ${SBC_DESIGN_TOKENS.border}; border-radius: ${SBC_DESIGN_TOKENS.radiusMd};
          padding: 1rem; color: ${SBC_DESIGN_TOKENS.text}; font-family: ${SBC_DESIGN_TOKENS.fontSans}; display: grid; gap: 0.7rem;
        }
        p { margin: 0; font-size: 0.9rem; color: ${SBC_DESIGN_TOKENS.textSecondary}; }
        .actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
        button { padding: 0.45rem 0.85rem; border-radius: ${SBC_DESIGN_TOKENS.radiusSm}; border: none; font-weight: 600; cursor: pointer; }
        .confirm { background: ${confirmBg}; color: #fff; }
        .cancel { background: ${SBC_DESIGN_TOKENS.border}; color: ${SBC_DESIGN_TOKENS.text}; }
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
