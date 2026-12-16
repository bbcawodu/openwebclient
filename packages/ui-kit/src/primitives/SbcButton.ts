import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';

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

    root.innerHTML = `
      <style>
        button {
          font: 800 0.92rem/1.2 var(--sbc-font-sans, system-ui, -apple-system, sans-serif);
          padding: 0.64rem 1.15rem;
          border-radius: var(--sbc-radius-sm, 8px);
          cursor: pointer;
          border: 2px solid ${variant === 'secondary' ? 'var(--sbc-border, rgba(255,212,71,0.3))' : 'transparent'};
          background: ${variant === 'secondary' ? 'var(--sbc-surface-alt, #241447)' : 'var(--sbc-cta-gradient, linear-gradient(110deg, #ffd447, #ff2a85))'};
          color: ${variant === 'secondary' ? 'var(--sbc-text, #fff9ec)' : 'var(--sbc-on-primary, #1a0a2e)'};
          transition: transform var(--sbc-duration-fast, 140ms) var(--sbc-ease-spring, ease),
            border-color var(--sbc-duration-fast, 140ms) ease, box-shadow var(--sbc-duration-fast, 140ms) ease;
        }
        button:focus-visible, button:hover {
          outline: none;
          border-color: var(--sbc-border-accent, #ffd447);
          transform: translateY(-2px) scale(1.03);
          box-shadow: var(--sbc-focus-glow, 0 0 0 3px rgba(255,212,71,0.45));
        }
        button:disabled { opacity: 0.45; cursor: not-allowed; }
      </style>
      <button type="button" ${disabled ? 'disabled' : ''}>${escapeHtml(label)}</button>
    `;
    root.querySelector('button')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-activate', { label, variant });
    });
  }
}
