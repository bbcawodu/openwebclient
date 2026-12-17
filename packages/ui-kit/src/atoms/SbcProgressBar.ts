import { BaseElement, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

export function computeProgressPercent(value: number, max: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((value / max) * 100)));
}

export class SbcProgressBar extends BaseElement {
  static get observedAttributes(): string[] { return ['value', 'max', 'label']; }
  connectedCallback(): void { this.render(); }
  attributeChangedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const value = Number(this.getAttribute('value') || 0);
    const max = Number(this.getAttribute('max') || 100);
    const pct = computeProgressPercent(value, max);
    const label = this.getAttribute('label') || 'Progress';

    root.innerHTML = `<style>.track{width:100%;height:6px;border-radius:999px;background:var(--sbc-surface-alt,#1b1e28);overflow:hidden}.fill{height:100%;width: ${pct}%;background:var(--sbc-primary,#e50914);transition:width 180ms ease}</style><div class="track" role="progressbar" aria-label="${escapeHtml(label)}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}"><div class="fill"></div></div>`;
  }
}
