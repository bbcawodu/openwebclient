import { BaseElement, emitComponentEvent, ensureShadowRoot } from '@openwebclient/ui-kit/dom-utils';

export class SbcLiveBadge extends BaseElement {
  static get observedAttributes(): string[] {
    return ['live', 'behind-sec'];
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
    const isLive = this.getAttribute('live') !== 'false';
    const behindSec = Math.max(0, Number(this.getAttribute('behind-sec') || 0));
    if (!isLive) {
      root.innerHTML = '';
      return;
    }

    const behind = behindSec > 5;
    root.innerHTML = `
      <style>
        .wrap { display: inline-flex; align-items: center; gap: 0.45rem; font-family: system-ui, sans-serif; }
        .pill { padding: 0.18rem 0.5rem; border-radius: 999px; font-size: 0.72rem; font-weight: 800; background: ${behind ? '#78350f' : '#dc2626'}; color: #fff; }
        button { padding: 0.22rem 0.55rem; border-radius: 6px; border: 1px solid #38bdf8; background: #0f172a; color: #38bdf8; font-size: 0.74rem; font-weight: 700; cursor: pointer; }
      </style>
      <div class="wrap">
        <span class="pill">${behind ? `-${Math.round(behindSec)}s BEHIND LIVE` : 'LIVE'}</span>
        ${behind ? '<button type="button" data-action="jump-live">Jump to Live</button>' : ''}
      </div>
    `;

    root.querySelector('button[data-action="jump-live"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-jump-live', { behindSec });
    });
  }
}
