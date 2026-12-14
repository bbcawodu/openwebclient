import { renderQrSvg } from '../../core/qrSvg.ts';
import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';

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

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const mode = this.getAttribute('mode') || 'email';
    const code = this.getAttribute('device-code') || 'ABCD-1234';
    const activationBase =
      this.getAttribute('activation-url') || 'https://activate.example.com/';

    const heading =
      mode === 'email'
        ? 'Sign In'
        : mode === 'quick-connect'
          ? 'Quick Connect'
          : 'Pair This Device';
    const instructions =
      mode === 'quick-connect'
        ? 'Approve this Quick Connect code on an authenticated companion client:'
        : 'Enter or scan this pairing code in your browser or mobile app:';

    root.innerHTML = `
      <style>
        .box {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1.25rem; max-width: 420px; color: #f8fafc; font-family: system-ui, sans-serif;
        }
        h3 { margin: 0 0 0.65rem; }
        .code {
          font: 700 1.4rem/1.2 ui-monospace, monospace; letter-spacing: 0.14em;
          background: #1e293b; padding: 0.65rem; border-radius: 6px; text-align: center;
          margin: 0.6rem 0 1rem; color: #7dd3fc;
        }
        input {
          width: 100%; box-sizing: border-box; padding: 0.55rem; margin-bottom: 0.65rem;
          border-radius: 6px; border: 1px solid #475569; background: #1e293b; color: #fff;
        }
        button {
          padding: 0.55rem 1rem; border-radius: 6px; border: none;
          background: #2563eb; color: #fff; font-weight: 600; cursor: pointer;
        }
      </style>
      <div class="box">
        <h3>${escapeHtml(heading)}</h3>
        ${this._statusMessage ? `<div class="status" role="status" style="margin-bottom:0.65rem;color:#7dd3fc;font-size:0.85rem;">${escapeHtml(this._statusMessage)}</div>` : ''}
        ${
          mode === 'email'
            ? `<form>
                 <input name="email" type="email" placeholder="user@example.com" required />
                 <input name="password" type="password" placeholder="Password (optional for demo)" />
                 <button type="submit">Continue</button>
               </form>`
            : `<p>${escapeHtml(instructions)}</p>
               ${mode === 'qr' || mode === 'quick-connect' ? `<div style="margin:0.5rem auto;width:fit-content;">${renderQrSvg(`${activationBase}?code=${code}`, { sizePx: 128 })}</div>` : ''}
               <div class="code">${escapeHtml(code)}</div>
               <button type="button" data-action="pair">${mode === 'quick-connect' ? 'Check Quick Connect' : 'Verify Pairing'}</button>`
        }
      </div>
    `;

    root.querySelector('form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = (root.querySelector('input[name="email"]') as HTMLInputElement | null)?.value || '';
      const password = (root.querySelector('input[name="password"]') as HTMLInputElement | null)?.value || '';
      emitComponentEvent(this, 'sbc-auth-submit', { mode: 'email', email, password });
    });

    root.querySelector('button[data-action="pair"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-auth-submit', { mode, code });
    });
  }
}
