import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '../domUtils.ts';
import { SBC_INTERACTIVE_CSS } from '../tokens.ts';

export class SbcEmptyState extends BaseElement {
  static get observedAttributes(): string[] { return ['title', 'message', 'action-label']; }
  connectedCallback(): void { this.render(); }
  attributeChangedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const title = this.getAttribute('title') || tComponent('empty.title', 'Nothing here yet');
    const message = this.getAttribute('message') || tComponent('empty.message', 'Items will appear here once available.');
    const actionLabel = this.getAttribute('action-label') || '';

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.empty{background:var(--sbc-surface);border:1px dashed var(--sbc-border-strong);border-radius:10px;padding:1.25rem;text-align:center;color:var(--sbc-text-secondary);font-family:var(--sbc-font-sans);display:grid;gap:.45rem;justify-items:center}
h4{margin:0;color:var(--sbc-text)}p{margin:0;font-size:.86rem;color:var(--sbc-text-muted)}
button{margin-top:.35rem;padding:.45rem .9rem;border-radius:6px;border:none;background:var(--sbc-primary);color:#fff;font-weight:700;cursor:pointer}
</style><div class="empty"><h4>${escapeHtml(title)}</h4><p>${escapeHtml(message)}</p>${actionLabel ? `<button type="button" data-action="cta">${escapeHtml(actionLabel)}</button>` : ''}</div>`;

    root.querySelector('button[data-action="cta"]')?.addEventListener('click', () => { emitComponentEvent(this, 'sbc-empty-action', { title }); });
  }
}
