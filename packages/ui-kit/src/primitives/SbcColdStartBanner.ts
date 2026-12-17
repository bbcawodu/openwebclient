import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

/** Single step in a 30-second cold-start guided walkthrough. */
export interface ColdStartStep {
  id: string;
  label: string;
  detail: string;
}

/** Plain-language definition paired with a technical or security term. */
export interface PlainGlossaryTerm {
  term: string;
  meaning: string;
}

/** Zero-framework 30-second walk-in orientation strip implementing RFC-001 §10.6 Level 2. */
export class SbcColdStartBanner extends BaseElement {
  #steps: ReadonlyArray<ColdStartStep> = [];
  #glossary: ReadonlyArray<PlainGlossaryTerm> = [];
  #collapsed = false;

  static get observedAttributes(): string[] {
    return ['heading', 'summary', 'cta-label'];
  }

  get steps(): ReadonlyArray<ColdStartStep> {
    return this.#steps;
  }

  set steps(value: ReadonlyArray<ColdStartStep>) {
    this.#steps = Array.isArray(value) ? value : [];
    this.render();
  }

  get glossary(): ReadonlyArray<PlainGlossaryTerm> {
    return this.#glossary;
  }

  set glossary(value: ReadonlyArray<PlainGlossaryTerm>) {
    this.#glossary = Array.isArray(value) ? value : [];
    this.render();
  }

  get collapsed(): boolean {
    return this.#collapsed;
  }

  set collapsed(value: boolean) {
    this.#collapsed = Boolean(value);
    this.render();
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

    const heading = this.getAttribute('heading') || 'New Here? 30-Second Guided Proof';
    const summary = this.getAttribute('summary') || 'Follow these steps to verify how this system works end-to-end.';
    const ctaLabel = this.getAttribute('cta-label') || '▶ Run 1-Click Proof';

    const stepsHtml = this.#steps
      .map(
        (step, idx) => `<button type="button" class="step-btn" data-step-id="${escapeHtml(step.id)}">
          <span class="step-num">${idx + 1}</span>
          <span><strong>${escapeHtml(step.label)}</strong><small>${escapeHtml(step.detail)}</small></span>
        </button>`,
      )
      .join('');

    const glossaryHtml = this.#glossary
      .map(
        (g) => `<span class="gloss-chip"><strong>${escapeHtml(g.term)}:</strong> ${escapeHtml(g.meaning)}</span>`,
      )
      .join('');

    root.innerHTML = `
      <style>
        .wrap {
          background: var(--sbc-surface-alt, #112238);
          border: 1px solid var(--sbc-border-accent, rgba(56, 217, 245, 0.42));
          border-inline-start: 4px solid var(--sbc-accent, #38d9f5);
          border-radius: var(--sbc-radius-md, 12px);
          padding: 0.9rem 1rem;
          color: var(--sbc-text, #eef6ff);
          font: 400 0.88rem/1.45 var(--sbc-font-sans, system-ui, -apple-system, sans-serif);
          display: grid;
          gap: 0.7rem;
        }
        .head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; }
        .head h3 { margin: 0; font-size: 0.98rem; color: var(--sbc-accent, #38d9f5); }
        .actions { display: flex; gap: 0.45rem; flex-wrap: wrap; }
        button {
          padding: 0.42rem 0.82rem; border-radius: 8px; cursor: pointer; font-weight: 700; font-size: 0.8rem;
          border: 1px solid var(--sbc-border, rgba(148, 184, 218, 0.32));
          background: var(--sbc-surface, #0b1626); color: var(--sbc-text, #eef6ff);
        }
        button.cta {
          background: var(--sbc-cta-gradient, linear-gradient(120deg, #38d9f5, #22c55e));
          color: var(--sbc-on-primary, #04121d); border-color: transparent;
        }
        .steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.55rem; }
        .step-btn { display: flex; align-items: flex-start; gap: 0.55rem; text-align: start; padding: 0.6rem 0.72rem; }
        .step-btn small { display: block; font-weight: 400; opacity: 0.82; margin-top: 0.14rem; }
        .step-num {
          min-width: 22px; height: 22px; border-radius: 999px; display: inline-grid; place-items: center;
          background: rgba(56, 217, 245, 0.18); color: #7dd3fc; font: 700 0.75rem ui-monospace, monospace;
        }
        .glossary { display: flex; flex-wrap: wrap; gap: 0.45rem; font-size: 0.78rem; }
        .gloss-chip {
          background: rgba(2, 6, 12, 0.42); border: 1px solid rgba(148, 184, 218, 0.22);
          border-radius: 7px; padding: 0.28rem 0.55rem;
        }
      </style>
      <section class="wrap" aria-label="${escapeHtml(heading)}">
        <div class="head">
          <div>
            <h3>${escapeHtml(heading)}</h3>
            <div>${escapeHtml(summary)}</div>
          </div>
          <div class="actions">
            <button type="button" class="cta" data-action="run-proof">${escapeHtml(ctaLabel)}</button>
            <button type="button" data-action="toggle">${this.#collapsed ? 'Show Guide' : 'Hide Guide'}</button>
          </div>
        </div>
        ${this.#collapsed ? '' : `${stepsHtml ? `<div class="steps">${stepsHtml}</div>` : ''}${glossaryHtml ? `<div class="glossary">${glossaryHtml}</div>` : ''}`}
      </section>
    `;

    root.querySelector('button[data-action="run-proof"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-cold-start-run', { heading });
    });

    root.querySelector('button[data-action="toggle"]')?.addEventListener('click', () => {
      this.#collapsed = !this.#collapsed;
      emitComponentEvent(this, 'sbc-cold-start-toggle', { collapsed: this.#collapsed });
      this.render();
    });

    root.querySelectorAll<HTMLButtonElement>('button[data-step-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-cold-start-step', { stepId: btn.getAttribute('data-step-id') || '' });
      });
    });
  }
}
