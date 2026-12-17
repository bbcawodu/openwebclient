import { BaseElement, emitComponentEvent, ensureShadowRoot } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

export class SbcLiveBadge extends BaseElement {
  static get observedAttributes(): string[] { return ['live', 'behind-sec']; }
  connectedCallback(): void { this.render(); }
  attributeChangedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const isLive = this.getAttribute('live') !== 'false';
    const behindSec = Math.max(0, Number(this.getAttribute('behind-sec') || 0));
    if (!isLive) { root.innerHTML = ''; return; }

    const behind = behindSec > 5;
    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.wrap{display:inline-flex;align-items:center;gap:.45rem;font-family:var(--sbc-font-sans,system-ui,sans-serif)}
.pill{padding:.18rem .5rem;border-radius:999px;font-size:.72rem;font-weight:800;font-variant-numeric:tabular-nums;background:${behind ? '#78350f' : 'var(--sbc-danger,#e50914)'};color:#fff}
button{padding:.22rem .55rem;border-radius:6px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface);color:var(--sbc-text);font-size:.74rem;font-weight:700;cursor:pointer}
</style><div class="wrap"><span class="pill">${behind ? `-${Math.round(behindSec)}s BEHIND LIVE` : 'LIVE'}</span>${behind ? '<button type="button" data-action="jump-live">Jump to Live</button>' : ''}</div>`;

    root.querySelector('button[data-action="jump-live"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-jump-live', { behindSec });
    });
  }
}
