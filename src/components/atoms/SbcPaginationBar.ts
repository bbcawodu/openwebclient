import { BaseElement, emitComponentEvent, ensureShadowRoot } from '../domUtils.ts';

export class SbcPaginationBar extends BaseElement {
  static get observedAttributes(): string[] {
    return ['page', 'total-pages'];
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
    const totalPages = Math.max(1, Number(this.getAttribute('total-pages') || 1));
    const page = Math.max(0, Math.min(totalPages - 1, Number(this.getAttribute('page') || 0)));

    root.innerHTML = `
      <style>
        .pager { display: flex; align-items: center; gap: 0.55rem; font-family: system-ui, sans-serif; color: #cbd5e1; }
        button { padding: 0.38rem 0.75rem; border-radius: 6px; border: 1px solid #475569; background: #1e293b; color: #f8fafc; font-weight: 600; cursor: pointer; }
        button:disabled { opacity: 0.45; cursor: not-allowed; }
        .meta { font-size: 0.8rem; color: #94a3b8; }
      </style>
      <nav class="pager" aria-label="Pagination">
        <button type="button" data-dir="prev" ${page === 0 ? 'disabled' : ''}>Prev</button>
        <span class="meta">Page ${page + 1} / ${totalPages}</span>
        <button type="button" data-dir="next" ${page >= totalPages - 1 ? 'disabled' : ''}>Next</button>
      </nav>
    `;

    root.querySelectorAll('button[data-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = btn.getAttribute('data-dir');
        const nextPage = dir === 'next' ? Math.min(totalPages - 1, page + 1) : Math.max(0, page - 1);
        emitComponentEvent(this, 'sbc-page-change', { page: nextPage, totalPages });
      });
    });
  }
}
