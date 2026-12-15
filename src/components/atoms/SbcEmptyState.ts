import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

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
    const title = this.getAttribute('title') || 'Nothing here yet';
    const message = this.getAttribute('message') || 'Items will appear here once available.';
    const actionLabel = this.getAttribute('action-label') || '';

    root.innerHTML = `
      <style>
        .empty {
          background: #0f172a; border: 1px dashed #334155; border-radius: 10px;
          padding: 1.25rem; text-align: center; color: #cbd5e1; font-family: system-ui, sans-serif;
          display: grid; gap: 0.45rem; justify-items: center;
        }
        h4 { margin: 0; color: #f8fafc; }
        p { margin: 0; font-size: 0.86rem; color: #94a3b8; }
        button {
          margin-top: 0.35rem; padding: 0.45rem 0.9rem; border-radius: 6px; border: none;
          background: #2563eb; color: #fff; font-weight: 600; cursor: pointer;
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
