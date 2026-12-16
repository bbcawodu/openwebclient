import { BaseElement, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

export class SbcContentRatingBug extends BaseElement {
  static get observedAttributes(): string[] {
    return ['rating', 'advisory', 'visible'];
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
    const rating = this.getAttribute('rating') || '';
    const advisory = this.getAttribute('advisory') || '';
    const visible = this.getAttribute('visible') !== 'false' && Boolean(rating);

    root.innerHTML = visible
      ? `<style>
          .bug {
            display: inline-grid; gap: 0.15rem; background: rgba(2,6,23,0.86);
            border-left: 3px solid #f59e0b; padding: 0.4rem 0.65rem; border-radius: 4px;
            color: #f8fafc; font-family: system-ui, sans-serif;
          }
          .code { font-weight: 800; font-size: 0.86rem; letter-spacing: 0.04em; }
          .adv { font-size: 0.74rem; color: #cbd5e1; }
        </style>
        <aside class="bug" role="note" aria-label="Content Rating">
          <span class="code">Rated ${escapeHtml(rating)}</span>
          ${advisory ? `<span class="adv">${escapeHtml(advisory)}</span>` : ''}
        </aside>`
      : '';
  }
}
