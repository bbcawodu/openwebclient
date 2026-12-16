import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_DESIGN_TOKENS } from '@openwebclient/ui-kit/tokens';

const WIZARD_STEPS = ['language', 'admin-account', 'libraries', 'remote-access', 'complete'] as const;

export class SbcSetupWizard extends BaseElement {
  private _stepIndex = 0;
  private _values: Record<string, string | boolean> = {
    locale: 'en-US',
    adminUsername: 'admin',
    libraryName: 'Movies & Series',
    allowRemote: true,
  };

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const step = WIZARD_STEPS[this._stepIndex] ?? 'language';
    const isLast = this._stepIndex >= WIZARD_STEPS.length - 1;

    let fields = '';
    if (step === 'language') {
      fields = `<label>Display Language <select name="locale"><option value="en-US">English (US)</option><option value="es-419">Español</option><option value="ja-JP">日本語</option><option value="ar-SA">العربية (RTL)</option></select></label>`;
    } else if (step === 'admin-account') {
      fields = `<input name="adminUsername" value="${escapeHtml(this._values['adminUsername'])}" placeholder="Admin username" /><input name="adminPassword" type="password" placeholder="Admin password" />`;
    } else if (step === 'libraries') {
      fields = `<input name="libraryName" value="${escapeHtml(this._values['libraryName'])}" placeholder="Initial media library name" />`;
    } else if (step === 'remote-access') {
      fields = `<label><input name="allowRemote" type="checkbox" ${this._values['allowRemote'] ? 'checked' : ''} /> Enable remote HTTPS connections & UPnP</label>`;
    } else {
      fields = `<p>Configuration ready for <strong>${escapeHtml(this._values['adminUsername'])}</strong> · Library: <strong>${escapeHtml(this._values['libraryName'])}</strong></p>`;
    }

    root.innerHTML = `
      <style>
        .wizard { background:${SBC_DESIGN_TOKENS.surface}; border:1px solid ${SBC_DESIGN_TOKENS.border}; border-radius:${SBC_DESIGN_TOKENS.radiusMd}; padding:1.25rem; max-width:480px; color:${SBC_DESIGN_TOKENS.text}; font-family:${SBC_DESIGN_TOKENS.fontSans}; display:grid; gap:0.75rem; }
        .meta { color:${SBC_DESIGN_TOKENS.accent}; font-size:0.78rem; font-weight:700; text-transform:uppercase; }
        input[type="text"], input[type="password"], input:not([type]), select { width:100%; box-sizing:border-box; padding:0.5rem; margin:0.25rem 0; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; border:1px solid ${SBC_DESIGN_TOKENS.borderStrong}; background:${SBC_DESIGN_TOKENS.surfaceAlt}; color:${SBC_DESIGN_TOKENS.text}; }
        .actions { display:flex; gap:0.55rem; }
        button { padding:0.45rem 0.9rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; border:none; background:${SBC_DESIGN_TOKENS.primary}; color:#fff; font-weight:600; cursor:pointer; }
        button.sec { background:${SBC_DESIGN_TOKENS.surfaceAlt}; border:1px solid ${SBC_DESIGN_TOKENS.borderStrong}; }
      </style>
      <section class="wizard" aria-label="${escapeHtml(tComponent('wizard.title', 'Server First-Run Setup Wizard'))}">
        <div class="meta">Setup Step ${this._stepIndex + 1} / ${WIZARD_STEPS.length} · ${escapeHtml(step)}</div>
        <div class="fields">${fields}</div>
        <div class="actions">
          ${this._stepIndex > 0 ? '<button type="button" class="sec" data-dir="back">Back</button>' : ''}
          <button type="button" data-dir="${isLast ? 'finish' : 'next'}">${isLast ? 'Finish Setup' : 'Next'}</button>
        </div>
      </section>
    `;

    const captureInputs = (): void => {
      root.querySelectorAll('input, select').forEach((el) => {
        const inp = el as HTMLInputElement;
        if (!inp.name) return;
        this._values[inp.name] = inp.type === 'checkbox' ? inp.checked : inp.value;
      });
    };

    root.querySelector('button[data-dir="back"]')?.addEventListener('click', () => {
      captureInputs();
      this._stepIndex = Math.max(0, this._stepIndex - 1);
      this.render();
    });
    root.querySelector('button[data-dir="next"]')?.addEventListener('click', () => {
      captureInputs();
      this._stepIndex = Math.min(WIZARD_STEPS.length - 1, this._stepIndex + 1);
      this.render();
    });
    root.querySelector('button[data-dir="finish"]')?.addEventListener('click', () => {
      captureInputs();
      emitComponentEvent(this, 'sbc-wizard-complete', { ...this._values });
    });
  }
}
