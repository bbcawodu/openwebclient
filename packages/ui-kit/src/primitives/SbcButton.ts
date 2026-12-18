import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';
import { SBC_INTERACTIVE_CSS } from '../tokens.ts';

export class SbcButton extends BaseElement {
  static get observedAttributes(): string[] {
    return ['label', 'variant', 'disabled'];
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
    const label = this.getAttribute('label') || this.textContent || 'Action';
    const variant = this.getAttribute('variant') || 'primary';
    const disabled = this.hasAttribute('disabled');

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
button{font:700 .9rem/1.2 var(--sbc-font-sans,system-ui,sans-serif);padding:.62rem 1.15rem;border-radius:var(--sbc-radius-sm,8px);cursor:pointer;border:1px solid ${variant === 'secondary' ? 'var(--sbc-border-strong,rgba(255,255,255,.16))' : 'transparent'};background:${variant === 'secondary' ? 'var(--sbc-surface-alt,#1b1e28)' : 'var(--sbc-cta-gradient,linear-gradient(180deg,#e50914,#c80710))'};color:${variant === 'secondary' ? 'var(--sbc-text,#f5f7fa)' : 'var(--sbc-on-primary,#fff)'}}
button:hover:not(:disabled){border-color:${variant === 'secondary' ? 'var(--sbc-border-hover, rgba(255,255,255,.32))' : 'transparent'};background:${variant === 'secondary' ? 'var(--sbc-surface-elevated,#232734)' : 'var(--sbc-primary-hover,#ff2330)'};transform:translateY(-1px)}
button:disabled{opacity:.45;cursor:not-allowed}
</style><button type="button" ${disabled ? 'disabled' : ''}>${escapeHtml(label)}</button>`;
    root.querySelector('button')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-activate', { label, variant });
    });
  }
}
