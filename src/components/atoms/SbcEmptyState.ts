import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '../domUtils.ts';
import { SBC_DESIGN_TOKENS } from '../tokens.ts';

export class SbcEmptyState extends BaseElement {
  static get observedAttributes(): string[] {
    return ['title', 'message', 'action-label'];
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
    const title = this.getAttribute('title') || tComponent('empty.title', 'Nothing here yet');
    const message = this.getAttribute('message') || tComponent('empty.message', 'Items will appear here once available.');
    const actionLabel = this.getAttribute('action-label') || '';

    root.innerHTML = `
      <style>
        .empty {
          background: ${SBC_DESIGN_TOKENS.surface}; border: 1px dashed ${SBC_DESIGN_TOKENS.border}; border-radius: ${SBC_DESIGN_TOKENS.radiusMd};
          padding: 1.25rem; text-align: center; color: ${SBC_DESIGN_TOKENS.textSecondary}; font-family: ${SBC_DESIGN_TOKENS.fontSans};
          display: grid; gap: 0.45rem; justify-items: center;
        }
        h4 { margin: 0; color: ${SBC_DESIGN_TOKENS.text}; }
        p { margin: 0; font-size: 0.86rem; color: ${SBC_DESIGN_TOKENS.textMuted}; }
        button {
          margin-top: 0.35rem; padding: 0.45rem 0.9rem; border-radius: ${SBC_DESIGN_TOKENS.radiusSm}; border: none;
          background: ${SBC_DESIGN_TOKENS.primary}; color: #fff; font-weight: 600; cursor: pointer;
        }
      </style>
      <div class="empty">
        <h4>${escapeHtml(title)}</h4>
        <p>${escapeHtml(message)}</p>
        ${actionLabel ? `<button type="button" data-action="cta">${escapeHtml(actionLabel)}</button>` : ''}
      </div>
    `;

    root.querySelector('button[data-action="cta"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-empty-action', { title });
    });
  }
}
