import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

/** Single onboarding walkthrough slide with title and description copy. */
export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
}

const DEFAULT_STEPS: ReadonlyArray<OnboardingStep> = [
  { id: 'welcome', title: 'Welcome to OpenClient', description: 'Stream seamlessly across browsers, Smart TVs, and game consoles.' },
  { id: 'profiles', title: 'Personal Profiles & Safety', description: 'Create family profiles with maturity PIN locks and personalized watchlists.' },
  { id: 'playback', title: 'Adaptive Streaming Ready', description: 'Enjoy instant resume, live DVR catch-up, and synchronized Watch Parties.' },
];

export class SbcOnboardingSplash extends BaseElement {
  private _steps: ReadonlyArray<OnboardingStep> = DEFAULT_STEPS;
  private _stepIndex = 0;

  static get observedAttributes(): string[] {
    return ['mode', 'app-name', 'status'];
  }

  set steps(list: ReadonlyArray<OnboardingStep> | null | undefined) {
    this._steps = Array.isArray(list) && list.length > 0 ? list : DEFAULT_STEPS;
    this._stepIndex = 0;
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
    const mode = this.getAttribute('mode') || 'onboarding';
    const appName = this.getAttribute('app-name') || 'OpenClient Media';
    const status = this.getAttribute('status') || 'Loading your library...';

    if (mode === 'splash') {
      root.innerHTML = `
        <style>
          .splash {
            display: grid; place-items: center; min-height: 220px; background: #020617;
            color: #f8fafc; border-radius: 12px; font-family: system-ui, sans-serif; text-align: center; padding: 2rem;
          }
          .brand { font-size: 1.6rem; font-weight: 800; letter-spacing: 0.04em; color: #38bdf8; }
          .status { margin-top: 0.5rem; color: #94a3b8; font-size: 0.9rem; }
        </style>
        <div class="splash" role="status" aria-live="polite">
          <div>
            <div class="brand">${escapeHtml(appName)}</div>
            <div class="status">${escapeHtml(status)}</div>
          </div>
        </div>
      `;
      return;
    }

    const active = this._steps[this._stepIndex] ?? DEFAULT_STEPS[0];
    const isLast = this._stepIndex >= this._steps.length - 1;

    root.innerHTML = `
      <style>
        .card {
          background: #0f172a; border: 1px solid #334155; border-radius: 12px;
          padding: 1.5rem; max-width: 520px; color: #f8fafc; font-family: system-ui, sans-serif;
          display: grid; gap: 0.75rem;
        }
        .step-meta { font-size: 0.78rem; color: #38bdf8; font-weight: 700; text-transform: uppercase; }
        h2 { margin: 0; font-size: 1.25rem; }
        p { margin: 0; color: #cbd5e1; }
        .actions { display: flex; gap: 0.6rem; margin-top: 0.35rem; }
        button { padding: 0.5rem 1rem; border-radius: 6px; border: none; font-weight: 600; cursor: pointer; }
        .primary { background: #2563eb; color: #fff; }
        .secondary { background: #1e293b; color: #e2e8f0; border: 1px solid #475569; }
      </style>
      <section class="card">
        <div class="step-meta">Step ${this._stepIndex + 1} of ${this._steps.length}</div>
        <h2>${escapeHtml(active?.title || '')}</h2>
        <p>${escapeHtml(active?.description || '')}</p>
        <div class="actions">
          <button type="button" class="primary" data-action="${isLast ? 'complete' : 'next'}">${isLast ? 'Get Started' : 'Next'}</button>
          <button type="button" class="secondary" data-action="skip">Skip</button>
        </div>
      </section>
    `;

    root.querySelector('button[data-action="next"]')?.addEventListener('click', () => {
      this._stepIndex = Math.min(this._steps.length - 1, this._stepIndex + 1);
      this.render();
    });
    root.querySelector('button[data-action="complete"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-onboarding-action', { action: 'complete' });
    });
    root.querySelector('button[data-action="skip"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-onboarding-action', { action: 'skip' });
    });
  }
}
