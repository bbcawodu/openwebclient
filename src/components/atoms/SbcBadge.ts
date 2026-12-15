import { BaseElement, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

export type BadgeTone = 'info' | 'live' | 'warn' | 'danger' | 'muted';

const TONE_COLORS: Readonly<Record<BadgeTone, { bg: string; fg: string }>> = {
  info: { bg: '#1e293b', fg: '#7dd3fc' },
  live: { bg: '#dc2626', fg: '#ffffff' },
  warn: { bg: '#78350f', fg: '#fde68a' },
  danger: { bg: '#7f1d1d', fg: '#fecaca' },
  muted: { bg: '#334155', fg: '#cbd5e1' },
};

export class SbcBadge extends BaseElement {
  static get observedAttributes(): string[] {
    return ['label', 'tone'];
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
    const label = this.getAttribute('label') || this.textContent || '';
    const toneKey = (this.getAttribute('tone') || 'info') as BadgeTone;
    const colors = TONE_COLORS[toneKey] ?? TONE_COLORS.info;

    root.innerHTML = `
      <style>
        .pill {
          display: inline-flex; align-items: center; padding: 0.16rem 0.5rem;
          border-radius: 999px; font: 700 0.72rem/1.2 system-ui, sans-serif;
          letter-spacing: 0.03em; background: ${colors.bg}; color: ${colors.fg};
        }
      </style>
      <span class="pill">${escapeHtml(label)}</span>
    `;
  }
}
