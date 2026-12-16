import { renderQrSvg } from '@openwebclient/core/qrSvg';
import { BaseElement, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

export class SbcQrCode extends BaseElement {
  static get observedAttributes(): string[] {
    return ['value', 'size', 'caption'];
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
    const value = this.getAttribute('value') || 'https://openclient.example.com/';
    const sizePx = Math.max(64, Number(this.getAttribute('size') || 128) || 128);
    const caption = this.getAttribute('caption') || '';
    const svg = renderQrSvg(value, { sizePx });

    root.innerHTML = `
      <style>
        .qr { display: inline-grid; justify-items: center; gap: 0.35rem; font-family: system-ui, sans-serif; }
        .cap { font-size: 0.78rem; color: #94a3b8; text-align: center; }
      </style>
      <figure class="qr" style="margin:0;">
        <div>${svg}</div>
        ${caption ? `<figcaption class="cap">${escapeHtml(caption)}</figcaption>` : ''}
      </figure>
    `;
  }
}
