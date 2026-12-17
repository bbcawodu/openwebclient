import { BaseElement, emitComponentEvent, ensureShadowRoot } from '../domUtils.ts';
import { SBC_INTERACTIVE_CSS } from '../tokens.ts';

export class SbcPaginationBar extends BaseElement {
  static get observedAttributes(): string[] { return ['page', 'total-pages']; }
  connectedCallback(): void { this.render(); }
  attributeChangedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const totalPages = Math.max(1, Number(this.getAttribute('total-pages') || 1));
    const page = Math.max(0, Math.min(totalPages - 1, Number(this.getAttribute('page') || 0)));

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.pager{display:flex;align-items:center;gap:.55rem;font-family:var(--sbc-font-sans,system-ui,sans-serif);color:var(--sbc-text-secondary)}
button{padding:.38rem .75rem;border-radius:6px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);font-weight:600;cursor:pointer}
button:disabled{opacity:.45;cursor:not-allowed}
.meta{font-size:.8rem;color:var(--sbc-text-muted);font-variant-numeric:tabular-nums}
</style><nav class="pager" aria-label="Pagination"><button type="button" data-dir="prev" ${page === 0 ? 'disabled' : ''}>Prev</button><span class="meta">Page ${page + 1} / ${totalPages}</span><button type="button" data-dir="next" ${page >= totalPages - 1 ? 'disabled' : ''}>Next</button></nav>`;

    root.querySelectorAll('button[data-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextPage = btn.getAttribute('data-dir') === 'next' ? Math.min(totalPages - 1, page + 1) : Math.max(0, page - 1);
        emitComponentEvent(this, 'sbc-page-change', { page: nextPage, totalPages });
      });
    });
  }
}
