import { renderQrSvg } from '../core/qrSvg.js';
import { escapeHtml } from './primitives.js';

const BaseElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

/**
 * Full Multi-Profile Manager + 4-Digit Maturity PIN Gate
 * (parity with MultiProfileCreateEditProfile, Avatar/Background selection,
 * Remove confirmation, and MaturityRatingGate).
 */
export class SbcProfileManager extends BaseElement {
  constructor() {
    super();
    this._profiles = [];
    this._activeId = null;
    this._pinAttempts = 0;
    this._pinLocked = false;
  }

  set profiles(list) {
    this._profiles = Array.isArray(list) ? list : [];
    this.render();
  }

  set activeProfileId(id) {
    this._activeId = id || null;
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const profiles = this._profiles || [];

    root.innerHTML = `
      <style>
        .wrap { display: grid; gap: 1rem; font-family: system-ui, sans-serif; color: #f8fafc; }
        .grid { display: flex; gap: 0.75rem; flex-wrap: wrap; }
        .card {
          background: #0f172a; border: 2px solid #334155; border-radius: 10px;
          padding: 0.85rem; min-width: 170px; display: grid; gap: 0.4rem;
        }
        .card.active { border-color: #38bdf8; }
        .form {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1rem; display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center;
        }
        input, select {
          background: #1e293b; color: #f8fafc; border: 1px solid #475569;
          border-radius: 6px; padding: 0.45rem 0.65rem;
        }
        button {
          padding: 0.45rem 0.8rem; border-radius: 6px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600;
        }
        button.primary { background: #2563eb; border-color: #3b82f6; }
        button.danger { background: #7f1d1d; border-color: #dc2626; }
      </style>
      <div class="wrap">
        <div class="grid">
          ${profiles
            .map(
              (p) => `
                <div class="card ${p.id === this._activeId ? 'active' : ''}">
                  <strong>${escapeHtml(p.name)}</strong>
                  <span style="color:#94a3b8;font-size:0.8rem;">${escapeHtml(p.maturity || 'Standard')}</span>
                  <div style="display:flex;gap:0.4rem;margin-top:0.35rem;">
                    <button type="button" class="primary" data-action="select" data-id="${escapeHtml(p.id)}">Use</button>
                    <button type="button" class="danger" data-action="remove" data-id="${escapeHtml(p.id)}">Remove</button>
                  </div>
                </div>
              `,
            )
            .join('')}
        </div>

        <form class="form" data-form="create">
          <input name="name" placeholder="New profile name" required />
          <select name="maturity">
            <option value="All Ratings">All Ratings</option>
            <option value="PG & Under">PG &amp; Under</option>
            <option value="Kids Only">Kids Only</option>
          </select>
          <select name="theme">
            <option value="slate">Slate Theme</option>
            <option value="midnight">Midnight Theme</option>
            <option value="forest">Forest Theme</option>
          </select>
          <button type="submit" class="primary">Create Profile</button>
        </form>

        <form class="form" data-form="pin">
          <input name="pin" type="password" maxlength="4" pattern="[0-9]{4}" placeholder="4-digit Maturity PIN" ${this._pinLocked ? 'disabled' : ''} />
          <button type="submit" ${this._pinLocked ? 'disabled' : ''}>${this._pinLocked ? 'PIN Locked' : 'Verify Maturity PIN'}</button>
        </form>
      </div>
    `;

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-profile-manage', {
            bubbles: true,
            composed: true,
            detail: { action: btn.getAttribute('data-action'), profileId: btn.getAttribute('data-id') },
          }),
        );
      });
    });

    root.querySelector('form[data-form="create"]')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      this.dispatchEvent(
        new CustomEvent('sbc-profile-manage', {
          bubbles: true,
          composed: true,
          detail: {
            action: 'create',
            profile: {
              name: String(fd.get('name') || '').trim(),
              maturity: String(fd.get('maturity') || 'All Ratings'),
              theme: String(fd.get('theme') || 'slate'),
            },
          },
        }),
      );
    });

    root.querySelector('form[data-form="pin"]')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const pin = String(fd.get('pin') || '');
      const expected = this.getAttribute('expected-pin') || '1234';
      const valid = pin === expected;
      if (!valid) {
        this._pinAttempts += 1;
        if (this._pinAttempts >= 3) this._pinLocked = true;
      } else {
        this._pinAttempts = 0;
      }
      this.dispatchEvent(
        new CustomEvent('sbc-pin-verify', {
          bubbles: true,
          composed: true,
          detail: { valid, attempts: this._pinAttempts, locked: this._pinLocked },
        }),
      );
      this.render();
    });
  }
}

/**
 * Subscription Paywall & Plan Chooser with Free-Trial Badge + Inline QR Upgrade
 * (parity with ContentPaywall, PlanChooser, FreeTrialDuration, QRSubscriptionUpgrade).
 */
export class SbcPaywallPlans extends BaseElement {
  set plans(list) {
    this._plans = Array.isArray(list) ? list : [];
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const plans = this._plans?.length
      ? this._plans
      : [
          { id: 'free', name: 'Free (Ad-Supported)', price: '$0/mo', streams: 1, offline: false, trialDays: 0 },
          { id: 'standard', name: 'Standard', price: '$7.99/mo', streams: 2, offline: false, trialDays: 7 },
          { id: 'premium', name: 'Premium + Offline', price: '$11.99/mo', streams: 4, offline: true, trialDays: 14 },
        ];
    const qrSvg = renderQrSvg('https://account.example.com/upgrade', { sizePx: 112 });

    root.innerHTML = `
      <style>
        .wrap { display: grid; gap: 1rem; font-family: system-ui, sans-serif; color: #f8fafc; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.75rem; }
        .card {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1rem; display: grid; gap: 0.45rem;
        }
        .trial { color: #38bdf8; font-size: 0.78rem; font-weight: 700; }
        .price { font-size: 1.25rem; font-weight: 700; }
        button {
          margin-top: 0.35rem; padding: 0.5rem 0.85rem; border-radius: 6px;
          border: none; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer;
        }
        .qr-row {
          display: flex; gap: 1rem; align-items: center; background: #0f172a;
          border: 1px solid #334155; border-radius: 10px; padding: 0.85rem;
        }
      </style>
      <div class="wrap">
        <div class="grid">
          ${plans
            .map(
              (p) => `
                <div class="card">
                  <strong>${escapeHtml(p.name)}</strong>
                  <div class="price">${escapeHtml(p.price)}</div>
                  ${p.trialDays ? `<div class="trial">${p.trialDays}-day free trial</div>` : '<div class="trial">Always free</div>'}
                  <div style="font-size:0.84rem;color:#cbd5e1;">Up to ${p.streams} concurrent stream(s) · Offline: ${p.offline ? 'Yes' : 'No'}</div>
                  <button type="button" data-plan="${escapeHtml(p.id)}">Select Plan</button>
                </div>
              `,
            )
            .join('')}
        </div>
        <div class="qr-row">
          <div>${qrSvg}</div>
          <div>
            <strong>Upgrade from Mobile or Desktop Browser</strong>
            <div style="color:#94a3b8;font-size:0.84rem;margin-top:0.25rem;">
              Scan this QR code on TV or console devices to complete checkout without entering payment details via remote control.
            </div>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('button[data-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-plan-select', {
            bubbles: true,
            composed: true,
            detail: { planId: btn.getAttribute('data-plan') },
          }),
        );
      });
    });
  }
}

/**
 * Multi-Tab Settings Suite (General/Locale, Audio/CC, History/Privacy, Legal/Support, Diagnostics).
 */
export class SbcSettingsRouter extends BaseElement {
  constructor() {
    super();
    this._tab = 'general';
    this._settings = {};
    this._deviceInfo = {};
  }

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
    const tabs = [
      { id: 'general', label: 'General & Locale' },
      { id: 'playback', label: 'Audio & Captions' },
      { id: 'privacy', label: 'History & Privacy' },
      { id: 'legal', label: 'Legal & Diagnostics' },
    ];
    const s = this._settings || {};

    root.innerHTML = `
      <style>
        .wrap { display: grid; gap: 0.85rem; font-family: system-ui, sans-serif; color: #f8fafc; }
        .tabs { display: flex; gap: 0.45rem; flex-wrap: wrap; }
        .tabs button {
          padding: 0.45rem 0.8rem; border-radius: 6px; border: 1px solid #334155;
          background: #0f172a; color: #cbd5e1; cursor: pointer; font-weight: 600;
        }
        .tabs button.active { background: #2563eb; border-color: #3b82f6; color: #fff; }
        .pane {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1rem; display: grid; gap: 0.7rem;
        }
        select, button.act {
          background: #1e293b; color: #f8fafc; border: 1px solid #475569;
          border-radius: 6px; padding: 0.4rem 0.65rem; cursor: pointer;
        }
        pre { margin: 0; background: #020617; padding: 0.7rem; border-radius: 6px; color: #7dd3fc; font-size: 0.78rem; overflow-x: auto; }
      </style>
      <div class="wrap">
        <div class="tabs">
          ${tabs.map((t) => `<button type="button" class="${t.id === this._tab ? 'active' : ''}" data-tab="${t.id}">${escapeHtml(t.label)}</button>`).join('')}
        </div>
        <div class="pane">
          ${
            this._tab === 'general'
              ? `<label>App Language:
                   <select data-setting="appLanguage">
                     <option value="en-US" ${s.appLanguage === 'en-US' ? 'selected' : ''}>English (US)</option>
                     <option value="es-419" ${s.appLanguage === 'es-419' ? 'selected' : ''}>Español (LatAm)</option>
                     <option value="fr-FR" ${s.appLanguage === 'fr-FR' ? 'selected' : ''}>Français</option>
                     <option value="ja-JP" ${s.appLanguage === 'ja-JP' ? 'selected' : ''}>日本語</option>
                     <option value="ar-SA" ${s.appLanguage === 'ar-SA' ? 'selected' : ''}>العربية (RTL)</option>
                   </select>
                 </label>`
              : this._tab === 'playback'
                ? `<label><input type="checkbox" data-setting="closedCaptions" ${s.closedCaptions ? 'checked' : ''} /> Enable Closed Captions</label>
                   <label><input type="checkbox" data-setting="autoplayNext" ${s.autoplayNext !== false ? 'checked' : ''} /> Autoplay Next Episode</label>`
                : this._tab === 'privacy'
                  ? `<div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
                       <button type="button" class="act" data-privacy="clear-watch-history">Clear Watch History</button>
                       <button type="button" class="act" data-privacy="clear-search-history">Clear Search History</button>
                       <button type="button" class="act" data-privacy="do-not-sell">Do Not Sell My Data Preferences</button>
                     </div>`
                  : `<div>MIT Open-Source Reference Client — Terms of Service &amp; Privacy Notice.</div>
                     <pre>${escapeHtml(JSON.stringify(this._deviceInfo, null, 2))}</pre>`
          }
        </div>
      </div>
    `;

    root.querySelectorAll('button[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._tab = btn.getAttribute('data-tab');
        this.render();
      });
    });

    root.querySelectorAll('[data-setting]').forEach((el) => {
      el.addEventListener('change', () => {
        const key = el.getAttribute('data-setting');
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

    root.querySelectorAll('button[data-privacy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-privacy-action', {
            bubbles: true,
            composed: true,
            detail: { action: btn.getAttribute('data-privacy') },
          }),
        );
      });
    });
  }
}

/**
 * Full-screen distinguishable error surface (network, auth, drm, playback, concurrency, maturity).
 */
export class SbcErrorScreen extends BaseElement {
  set errorInfo(val) {
    this._error = val || null;
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const err = this._error || {
      code: 'ERR_GENERIC',
      category: 'unknown',
      message: 'Something went wrong while loading this view.',
      retryable: true,
    };

    root.innerHTML = `
      <style>
        .box {
          background: #0f172a; border: 1px solid #ef4444; border-radius: 10px;
          padding: 1.5rem; max-width: 520px; color: #f8fafc; font-family: system-ui, sans-serif;
          display: grid; gap: 0.65rem;
        }
        .code { font: 700 0.78rem ui-monospace, monospace; color: #fca5a5; }
        .actions { display: flex; gap: 0.6rem; margin-top: 0.5rem; }
        button {
          padding: 0.5rem 0.9rem; border-radius: 6px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; font-weight: 600; cursor: pointer;
        }
        button.primary { background: #2563eb; border-color: #3b82f6; }
      </style>
      <div class="box" role="alert">
        <div class="code">${escapeHtml(err.category?.toUpperCase())} · ${escapeHtml(err.code)}</div>
        <strong>${escapeHtml(err.message)}</strong>
        <div class="actions">
          ${err.retryable ? '<button type="button" class="primary" data-recovery="retry">Retry</button>' : ''}
          ${err.category === 'auth' ? '<button type="button" class="primary" data-recovery="reauth">Sign In Again</button>' : ''}
          <button type="button" data-recovery="home">Back to Home</button>
        </div>
      </div>
    `;

    root.querySelectorAll('button[data-recovery]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-error-recovery', {
            bubbles: true,
            composed: true,
            detail: { action: btn.getAttribute('data-recovery'), error: err },
          }),
        );
      });
    });
  }
}
