import { BaseElement, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

const SIZE_PX: Readonly<Record<string, number>> = { sm: 16, md: 24, lg: 36 };

export class SbcSpinner extends BaseElement {
  static get observedAttributes(): string[] { return ['label', 'size']; }
  connectedCallback(): void { this.render(); }
  attributeChangedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const label = this.getAttribute('label') || 'Loading...';
    const px = SIZE_PX[this.getAttribute('size') || 'md'] ?? 24;

    root.innerHTML = `<style>.wrap{display:inline-flex;align-items:center;gap:.5rem;color:var(--sbc-text-secondary,#cbd2dc);font:500 .85rem/1.2 var(--sbc-font-sans,system-ui,sans-serif)}.ring{width:${px}px;height:${px}px;border-radius:50%;border:3px solid var(--sbc-border-strong,rgba(255,255,255,.16));border-top-color:var(--sbc-primary,#e50914);animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}</style><div class="wrap" role="status" aria-live="polite"><span class="ring" aria-hidden="true"></span><span>${escapeHtml(label)}</span></div>`;
  }
}
