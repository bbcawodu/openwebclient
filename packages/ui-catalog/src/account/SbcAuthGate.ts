import { renderQrSvg } from '@openwebclient/core/qrSvg';
import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

const HEADINGS: Readonly<Record<string, string>> = {
  email: 'Sign In',
  register: 'Create Account',
  'forgot-password': 'Reset Password',
  'quick-connect': 'Quick Connect',
};

export class SbcAuthGate extends BaseElement {
  private _statusMessage = '';

  static get observedAttributes(): string[] {
    return ['mode', 'device-code', 'activation-url'];
  }

  set statusMessage(msg: string | null | undefined) {
    this._statusMessage = msg ? String(msg) : '';
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  attributeChangedCallback(): void {
    this.render();
  }

  private renderBody(mode: string, code: string, activationBase: string): string {
    if (mode === 'email') {
      return `<form>
        <input name="email" type="email" placeholder="user@example.com" required />
        <input name="password" type="password" placeholder="Password (optional for demo)" />
        <div class="row">
          <button type="submit">Continue</button>
          <button type="button" class="link" data-switch="register">Create Account</button>
          <button type="button" class="link" data-switch="forgot-password">Forgot Password?</button>
        </div>
      </form>`;
    }

    if (mode === 'register') {
      return `<form>
        <input name="displayName" type="text" placeholder="Display name" required />
        <input name="email" type="email" placeholder="user@example.com" required />
        <input name="password" type="password" placeholder="Create password (min 8 chars)" required />
        <label class="tos"><input name="acceptTos" type="checkbox" required /> I accept the Terms of Service</label>
        <div class="row">
          <button type="submit">Create Account</button>
          <button type="button" class="link" data-switch="email">Back to Sign In</button>
        </div>
      </form>`;
    }

    if (mode === 'forgot-password') {
      return `<form>
        <input name="email" type="email" placeholder="Account email" required />
        <div class="row">
          <button type="submit">Send Reset Link</button>
          <button type="button" class="link" data-switch="email">Back to Sign In</button>
        </div>
      </form>`;
    }

    const instructions =
      mode === 'quick-connect'
        ? 'Approve this Quick Connect code on an authenticated companion client:'
        : 'Enter or scan this pairing code in your browser or mobile app:';
    return `<p>${escapeHtml(instructions)}</p>
      ${mode === 'qr' || mode === 'quick-connect' ? `<div style="margin:0.5rem auto;width:fit-content;">${renderQrSvg(`${activationBase}?code=${code}`, { sizePx: 128 })}</div>` : ''}
      <div class="code">${escapeHtml(code)}</div>
      <button type="button" data-action="pair">${mode === 'quick-connect' ? 'Check Quick Connect' : 'Verify Pairing'}</button>`;
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const mode = this.getAttribute('mode') || 'email';
    const code = this.getAttribute('device-code') || 'ABCD-1234';
    const activationBase = this.getAttribute('activation-url') || 'https://activate.example.com/';
    const heading = HEADINGS[mode] || 'Pair This Device';

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.box{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border-strong);border-radius:12px;padding:1.25rem;max-width:420px;color:var(--sbc-text);font-family:var(--sbc-font-sans)}
h3{margin:0 0 .65rem}
.code{font:700 1.4rem/1.2 var(--sbc-font-mono,monospace);font-variant-numeric:tabular-nums;letter-spacing:.14em;background:var(--sbc-surface-deep);padding:.65rem;border-radius:8px;text-align:center;margin:.6rem 0 1rem;color:var(--sbc-highlight)}
input[type="email"],input[type="password"],input[type="text"]{width:100%;padding:.55rem;margin-bottom:.65rem;border-radius:8px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-deep);color:var(--sbc-text)}
.tos{display:flex;gap:.45rem;align-items:center;font-size:.82rem;color:var(--sbc-text-secondary);margin-bottom:.75rem}
.row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}
button{padding:.55rem 1rem;border-radius:8px;border:none;background:var(--sbc-primary,#e50914);color:var(--sbc-on-primary,#fff);font-weight:700;cursor:pointer}
button.link{background:transparent;color:var(--sbc-text-secondary);padding:.35rem .5rem;font-size:.84rem}
.status{margin-bottom:.65rem;color:var(--sbc-highlight);font-size:.85rem}
</style><div class="box"><h3>${escapeHtml(heading)}</h3>${this._statusMessage ? `<div class="status" role="status">${escapeHtml(this._statusMessage)}</div>` : ''}${this.renderBody(mode, code, activationBase)}</div>`;

    root.querySelector('form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = (root.querySelector('input[name="email"]') as HTMLInputElement | null)?.value || '';
      const password = (root.querySelector('input[name="password"]') as HTMLInputElement | null)?.value || '';
      const displayName = (root.querySelector('input[name="displayName"]') as HTMLInputElement | null)?.value || '';
      const acceptTos = Boolean((root.querySelector('input[name="acceptTos"]') as HTMLInputElement | null)?.checked);
      emitComponentEvent(this, 'sbc-auth-submit', { mode, email, password, displayName, acceptTos });
    });

    root.querySelectorAll('button[data-switch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.getAttribute('data-switch');
        if (nextMode) this.setAttribute('mode', nextMode);
      });
    });

    root.querySelector('button[data-action="pair"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-auth-submit', { mode, code });
    });
  }
}
