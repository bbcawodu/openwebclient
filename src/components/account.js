import { renderQrSvg } from '../core/qrSvg.js';
import { escapeHtml } from './primitives.js';

const BaseElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

export class SbcAuthGate extends BaseElement {
  static get observedAttributes() {
    return ['mode', 'device-code'];
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const mode = this.getAttribute('mode') || 'email'; // email | pin | qr
    const code = this.getAttribute('device-code') || 'ABCD-1234';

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
        <h3>${mode === 'email' ? 'Sign In' : mode === 'quick-connect' ? 'Quick Connect' : 'Pair This Device'}</h3>
        ${
          mode === 'email'
            ? `<form>
                 <input name="email" type="email" placeholder="user@example.com" required />
                 <button type="submit">Continue</button>
               </form>`
            : `<p>${mode === 'quick-connect' ? 'Approve this Quick Connect code on an authenticated Jellyfin client:' : 'Enter or scan this pairing code in your browser or mobile app:'}</p>
               ${mode === 'qr' || mode === 'quick-connect' ? `<div style="margin:0.5rem auto;width:fit-content;">${renderQrSvg(`https://activate.example.com/?code=${code}`, { sizePx: 128 })}</div>` : ''}
               <div class="code">${escapeHtml(code)}</div>
               <button type="button" data-action="pair">${mode === 'quick-connect' ? 'Check Quick Connect' : 'Verify Pairing'}</button>`
        }
      </div>
    `;

    root.querySelector('form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = root.querySelector('input[name="email"]')?.value || '';
      this.dispatchEvent(
        new CustomEvent('sbc-auth-submit', {
          bubbles: true,
          composed: true,
          detail: { mode: 'email', email },
        }),
      );
    });

    root.querySelector('button[data-action="pair"]')?.addEventListener('click', () => {
      this.dispatchEvent(
        new CustomEvent('sbc-auth-submit', {
          bubbles: true,
          composed: true,
          detail: { mode, code },
        }),
      );
    });
  }
}

export class SbcProfileSwitcher extends BaseElement {
  set profiles(list) {
    this._profiles = Array.isArray(list) ? list : [];
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const profiles = this._profiles || [
      { id: 'p-1', name: 'Primary', maturity: 'All Ages + Mature' },
      { id: 'p-2', name: 'Kids', maturity: 'PG Only' },
    ];

    root.innerHTML = `
      <style>
        .grid { display: flex; gap: 0.75rem; flex-wrap: wrap; font-family: system-ui, sans-serif; }
        button {
          background: #0f172a; border: 2px solid #334155; border-radius: 10px;
          padding: 0.9rem 1.1rem; color: #f8fafc; cursor: pointer; min-width: 140px; text-align: left;
        }
        button:focus-visible, button:hover { border-color: #38bdf8; outline: none; }
        .name { font-weight: 700; margin-bottom: 0.25rem; }
        .sub { font-size: 0.78rem; color: #94a3b8; }
      </style>
      <div class="grid">
        ${profiles
          .map(
            (p) => `
              <button type="button" data-id="${escapeHtml(p.id)}">
                <div class="name">${escapeHtml(p.name)}</div>
                <div class="sub">${escapeHtml(p.maturity || 'Standard')}</div>
              </button>
            `,
          )
          .join('')}
      </div>
    `;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        this.dispatchEvent(
          new CustomEvent('sbc-profile-select', {
            bubbles: true,
            composed: true,
            detail: { profileId: id },
          }),
        );
      });
    });
  }
}

export class SbcSettingsPanel extends BaseElement {
  set settings(val) {
    this._settings = val || {};
    this.render();
  }

  set deviceInfo(val) {
    this._deviceInfo = val || {};
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const s = this._settings || {};
    const d = this._deviceInfo || {};

    root.innerHTML = `
      <style>
        .panel {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1.15rem; color: #f8fafc; font-family: system-ui, sans-serif;
          display: grid; gap: 0.75rem; max-width: 560px;
        }
        label { display: flex; justify-content: space-between; align-items: center; gap: 1rem; font-size: 0.9rem; }
        select, button {
          background: #1e293b; color: #f8fafc; border: 1px solid #475569;
          border-radius: 6px; padding: 0.35rem 0.6rem;
        }
        pre {
          margin: 0; background: #020617; padding: 0.75rem; border-radius: 6px;
          font-size: 0.78rem; color: #7dd3fc; overflow-x: auto;
        }
      </style>
      <div class="panel">
        <label>
          <span>Closed Captions</span>
          <input type="checkbox" data-key="closedCaptions" ${s.closedCaptions ? 'checked' : ''} />
        </label>
        <label>
          <span>Autoplay Next Episode</span>
          <input type="checkbox" data-key="autoplayNext" ${s.autoplayNext !== false ? 'checked' : ''} />
        </label>
        <label>
          <span>Audio Language</span>
          <select data-key="audioLanguage">
            <option value="en-US" ${s.audioLanguage === 'en-US' ? 'selected' : ''}>English (US)</option>
            <option value="ja-JP" ${s.audioLanguage === 'ja-JP' ? 'selected' : ''}>Japanese</option>
            <option value="es-419" ${s.audioLanguage === 'es-419' ? 'selected' : ''}>Spanish</option>
          </select>
        </label>
        <pre>${escapeHtml(JSON.stringify(d, null, 2))}</pre>
      </div>
    `;

    root.querySelectorAll('[data-key]').forEach((el) => {
      el.addEventListener('change', () => {
        const key = el.getAttribute('data-key');
        const value = el.type === 'checkbox' ? el.checked : el.value;
        this.dispatchEvent(
          new CustomEvent('sbc-setting-change', {
            bubbles: true,
            composed: true,
            detail: { key, value },
          }),
        );
      });
    });
  }
}
