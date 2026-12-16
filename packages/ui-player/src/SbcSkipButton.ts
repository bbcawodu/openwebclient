import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

export class SbcSkipButton extends BaseElement {
  static get observedAttributes(): string[] {
    return ['label', 'segment-type', 'visible'];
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
    const visible = this.getAttribute('visible') !== 'false';
    const segmentType = this.getAttribute('segment-type') || 'intro';
    const label = this.getAttribute('label') || `Skip ${segmentType}`;

    root.innerHTML = visible
      ? `<style>
          button {
            padding: 0.45rem 0.9rem; border-radius: 6px; border: 1px solid #f8fafc;
            background: rgba(15,23,42,0.92); color: #f8fafc; font: 700 0.84rem/1.2 system-ui, sans-serif;
            cursor: pointer;
          }
          button:hover, button:focus-visible { background: #2563eb; border-color: #38bdf8; outline: none; }
        </style>
        <button type="button" data-action="skip">${escapeHtml(label)}</button>`
      : '';

    root.querySelector('button[data-action="skip"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-skip-segment', { segmentType, label });
    });
  }
}
