import { renderQrSvg } from '../../core/qrSvg.ts';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

export interface SubscriptionPlan {
  id: string;
  name: string;
  price: string;
  streams: number;
  offline: boolean;
  trialDays: number;
}

const DEFAULT_PLANS: ReadonlyArray<SubscriptionPlan> = [
  { id: 'free', name: 'Free (Ad-Supported)', price: '$0/mo', streams: 1, offline: false, trialDays: 0 },
  { id: 'standard', name: 'Standard', price: '$7.99/mo', streams: 2, offline: false, trialDays: 7 },
  { id: 'premium', name: 'Premium + Offline', price: '$11.99/mo', streams: 4, offline: true, trialDays: 14 },
];

export class SbcPaywallPlans extends BaseElement {
  private _plans: ReadonlyArray<SubscriptionPlan> = [];

  set plans(list: ReadonlyArray<SubscriptionPlan> | null | undefined) {
    this._plans = Array.isArray(list) ? list : [];
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const plans = this._plans.length ? this._plans : DEFAULT_PLANS;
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
                  <div class="trial">${p.trialDays ? `${p.trialDays}-day free trial` : 'Always free'}</div>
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
        emitComponentEvent(this, 'sbc-plan-select', { planId: btn.getAttribute('data-plan') });
      });
    });
  }
}
