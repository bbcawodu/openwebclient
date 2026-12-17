import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '../domUtils.ts';
import { SBC_INTERACTIVE_CSS } from '../tokens.ts';

export class SbcConfirmDialog extends BaseElement {
  static get observedAttributes(): string[] { return ['prompt', 'confirm-label', 'cancel-label', 'tone']; }
  connectedCallback(): void { this.render(); }
  attributeChangedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const prompt = this.getAttribute('prompt') || tComponent('confirm.prompt', 'Are you sure you want to continue?');
    const confirmLabel = this.getAttribute('confirm-label') || tComponent('confirm.ok', 'Confirm');
    const cancelLabel = this.getAttribute('cancel-label') || tComponent('confirm.cancel', 'Cancel');
    const confirmBg = this.getAttribute('tone') === 'danger' ? 'var(--sbc-danger,#e50914)' : 'var(--sbc-primary,#e50914)';

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.dialog{background:var(--sbc-surface);border:1px solid var(--sbc-border-strong);border-radius:10px;padding:1rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.7rem}
p{margin:0;font-size:.9rem;color:var(--sbc-text-secondary)}
.actions{display:flex;gap:.5rem;flex-wrap:wrap}
button{padding:.45rem .85rem;border-radius:6px;border:none;font-weight:700;cursor:pointer}
.confirm{background:${confirmBg};color:#fff}
.cancel{background:var(--sbc-surface-alt);border:1px solid var(--sbc-border-strong);color:var(--sbc-text)}
</style><div class="dialog" role="alertdialog" aria-label="${escapeHtml(prompt)}"><p>${escapeHtml(prompt)}</p><div class="actions"><button type="button" class="confirm" data-action="confirm">${escapeHtml(confirmLabel)}</button><button type="button" class="cancel" data-action="cancel">${escapeHtml(cancelLabel)}</button></div></div>`;

    root.querySelector('button[data-action="confirm"]')?.addEventListener('click', () => { emitComponentEvent(this, 'sbc-confirm', { prompt }); });
    root.querySelector('button[data-action="cancel"]')?.addEventListener('click', () => { emitComponentEvent(this, 'sbc-cancel', { prompt }); });
  }
}
