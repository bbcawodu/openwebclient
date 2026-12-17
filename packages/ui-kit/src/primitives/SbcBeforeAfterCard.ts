import { BaseElement, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

/** Side-by-side status-quo vs. enforced-architecture contrast payload. */
export interface BeforeAfterContrast {
  beforeTitle: string;
  beforeCode?: string;
  beforeDetail: string;
  afterTitle: string;
  afterCode?: string;
  afterDetail: string;
}

/** Zero-framework Before-vs-After blast-radius / ROI contrast card (RFC-001 §10.6 Level 2). */
export class SbcBeforeAfterCard extends BaseElement {
  #contrast: BeforeAfterContrast = {
    beforeTitle: 'Without Boundary Enforcement',
    beforeDetail: 'A single bug leaks neighboring tenant or environment state.',
    afterTitle: 'With Enforced Contract',
    afterDetail: 'Infrastructure rejects out-of-scope access automatically.',
  };

  get contrast(): BeforeAfterContrast {
    return this.#contrast;
  }

  set contrast(value: BeforeAfterContrast) {
    if (!value) return;
    this.#contrast = value;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const c = this.#contrast;

    root.innerHTML = `
      <style>
        .grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 0.8rem;
          font: 400 0.86rem/1.45 var(--sbc-font-sans, system-ui, -apple-system, sans-serif);
          color: var(--sbc-text, #eef6ff);
        }
        .card { border-radius: 11px; padding: 0.85rem 1rem; display: grid; gap: 0.45rem; }
        .fail { background: rgba(239, 68, 68, 0.08); border: 1px solid rgba(239, 68, 68, 0.42); }
        .pass { background: rgba(34, 197, 94, 0.08); border: 1px solid rgba(34, 197, 94, 0.42); }
        .title { font: 700 0.74rem ui-monospace, monospace; text-transform: uppercase; letter-spacing: 0.08em; }
        .fail .title { color: #fca5a5; }
        .pass .title { color: #86efac; }
        .code {
          font: 600 0.78rem ui-monospace, monospace;
          background: rgba(2, 6, 12, 0.72);
          padding: 0.45rem 0.65rem;
          border-radius: 7px;
          word-break: break-all;
        }
      </style>
      <div class="grid" role="region" aria-label="Before and After Architecture Comparison">
        <div class="card fail">
          <span class="title">✕ ${escapeHtml(c.beforeTitle)}</span>
          ${c.beforeCode ? `<div class="code">${escapeHtml(c.beforeCode)}</div>` : ''}
          <div>${escapeHtml(c.beforeDetail)}</div>
        </div>
        <div class="card pass">
          <span class="title">✓ ${escapeHtml(c.afterTitle)}</span>
          ${c.afterCode ? `<div class="code">${escapeHtml(c.afterCode)}</div>` : ''}
          <div>${escapeHtml(c.afterDetail)}</div>
        </div>
      </div>
    `;
  }
}
