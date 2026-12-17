import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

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
      root.innerHTML = `<style>.splash{display:grid;place-items:center;min-height:220px;background:var(--sbc-surface-deep,#08090d);color:var(--sbc-text,#f5f7fa);border-radius:12px;font-family:var(--sbc-font-sans);text-align:center;padding:2rem}.brand{font-size:1.6rem;font-weight:800;letter-spacing:.04em;color:var(--sbc-primary,#e50914)}.status{margin-top:.5rem;color:var(--sbc-text-muted);font-size:.9rem}</style><div class="splash" role="status" aria-live="polite"><div><div class="brand">${escapeHtml(appName)}</div><div class="status">${escapeHtml(status)}</div></div></div>`;
      return;
    }

    const active = this._steps[this._stepIndex] ?? DEFAULT_STEPS[0];
    const isLast = this._stepIndex >= this._steps.length - 1;

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.card{background:var(--sbc-surface);border:1px solid var(--sbc-border-strong);border-radius:12px;padding:1.5rem;max-width:520px;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.75rem}
.step-meta{font-size:.78rem;color:var(--sbc-primary);font-weight:700;text-transform:uppercase;font-variant-numeric:tabular-nums}
h2{margin:0;font-size:1.25rem}p{margin:0;color:var(--sbc-text-secondary)}
.actions{display:flex;gap:.6rem;margin-top:.35rem}
button{padding:.5rem 1rem;border-radius:8px;border:none;font-weight:700;cursor:pointer}
.primary{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff)}
.secondary{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong)}
</style><section class="card"><div class="step-meta">Step ${this._stepIndex + 1} of ${this._steps.length}</div><h2>${escapeHtml(active?.title || '')}</h2><p>${escapeHtml(active?.description || '')}</p><div class="actions"><button type="button" class="primary" data-action="${isLast ? 'complete' : 'next'}">${isLast ? 'Get Started' : 'Next'}</button><button type="button" class="secondary" data-action="skip">Skip</button></div></section>`;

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
