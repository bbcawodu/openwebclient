import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

export class SbcSkipButton extends BaseElement {
  static get observedAttributes(): string[] { return ['label', 'segment-type', 'visible']; }
  connectedCallback(): void { this.render(); }
  attributeChangedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const visible = this.getAttribute('visible') !== 'false';
    const segmentType = this.getAttribute('segment-type') || 'intro';
    const label = this.getAttribute('label') || `Skip ${segmentType}`;

    root.innerHTML = visible
      ? `<style>${SBC_INTERACTIVE_CSS}
button{padding:.48rem .95rem;border-radius:8px;border:1px solid var(--sbc-hud-border-strong, rgba(255,255,255,.35));background:rgba(11,12,16,.78);backdrop-filter:blur(12px);color:#f5f7fa;font:700 .84rem/1.2 var(--sbc-font-sans,system-ui,sans-serif);cursor:pointer}
button:hover{background:#fff;color:#0b0c10;border-color:transparent}
</style><button type="button" data-action="skip">${escapeHtml(label)}</button>`
      : '';

    root.querySelector('button[data-action="skip"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-skip-segment', { segmentType, label });
    });
  }
}
