import { BaseElement, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

export type BadgeTone = 'info' | 'live' | 'warn' | 'danger' | 'muted';

const TONE_COLORS: Readonly<Record<BadgeTone, { bg: string; fg: string }>> = {
  info: { bg: 'var(--sbc-surface-alt,#1b1e28)', fg: 'var(--sbc-text,#f5f7fa)' },
  live: { bg: 'var(--sbc-danger,#e50914)', fg: '#fff' },
  warn: { bg: '#78350f', fg: '#fde68a' },
  danger: { bg: '#7f1d1d', fg: '#fecaca' },
  muted: { bg: 'var(--sbc-surface,#14161d)', fg: 'var(--sbc-text-secondary,#cbd2dc)' },
};

export class SbcBadge extends BaseElement {
  static get observedAttributes(): string[] { return ['label', 'tone']; }
  connectedCallback(): void { this.render(); }
  attributeChangedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const label = this.getAttribute('label') || this.textContent || '';
    const colors = TONE_COLORS[(this.getAttribute('tone') || 'info') as BadgeTone] ?? TONE_COLORS.info;

    root.innerHTML = `<style>.pill{display:inline-flex;align-items:center;padding:.16rem .5rem;border-radius:999px;font:700 .72rem/1.2 var(--sbc-font-sans,system-ui,sans-serif);letter-spacing:.03em;background:${colors.bg};color:${colors.fg};border:1px solid var(--sbc-border,rgba(255,255,255,.1))}</style><span class="pill">${escapeHtml(label)}</span>`;
  }
}
