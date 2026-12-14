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
          font: 600 0.92rem/1.2 system-ui, -apple-system, sans-serif;
          padding: 0.6rem 1.05rem;
          border-radius: 6px;
          cursor: pointer;
          border: 2px solid transparent;
          background: ${variant === 'secondary' ? 'var(--sbc-surface-2, #1e293b)' : 'var(--sbc-accent, #2563eb)'};
          color: var(--sbc-text, #f8fafc);
          transition: transform 0.1s ease, border-color 0.1s ease;
        }
        button:focus-visible, button:hover {
          outline: none;
          border-color: var(--sbc-focus-ring, #38bdf8);
          transform: scale(1.02);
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
