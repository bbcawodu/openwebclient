import { renderQrSvg } from '@openwebclient/core/qrSvg';
import type { BillingProviderKind } from '@openwebclient/platform/billing/index';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

/** Subscription tier offer detailing price label, stream concurrency, offline entitlement, and trial days. */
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
  private _billingProvider: BillingProviderKind = 'web-qr';
  private _trialEligible = true;

  set plans(list: ReadonlyArray<SubscriptionPlan> | null | undefined) {
    this._plans = Array.isArray(list) ? list : [];
    this.render();
  }

  set billingProvider(provider: BillingProviderKind) {
    this._billingProvider = provider || 'web-qr';
    this.render();
  }

  set trialEligible(eligible: boolean) {
    this._trialEligible = Boolean(eligible);
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const plans = this._plans.length ? this._plans : DEFAULT_PLANS;
    const isNativeStore = this._billingProvider !== 'web-qr';
    const qrSvg = renderQrSvg('https://account.example.com/upgrade', { sizePx: 112 });

    root.innerHTML = `
      <style>
        .wrap { display: grid; gap: 1rem; font-family: system-ui, sans-serif; color: #f8fafc; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.75rem; }
        .card { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 1rem; display: grid; gap: 0.45rem; }
        .trial { color: #38bdf8; font-size: 0.78rem; font-weight: 700; }
        .price { font-size: 1.25rem; font-weight: 700; }
        button { margin-top: 0.35rem; padding: 0.5rem 0.85rem; border-radius: 6px; border: none; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; }
        .restore { background: #1e293b; border: 1px solid #475569; width: fit-content; }
        .qr-row { display: flex; gap: 1rem; align-items: center; background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 0.85rem; }
      </style>
      <div class="wrap">
        <div class="grid">
          ${plans
            .map((p) => {
              const trialCopy =
                p.trialDays <= 0
                  ? 'Always free'
                  : this._trialEligible
                    ? `${p.trialDays}-day free trial`
                    : 'Trial already used · billed immediately';
              return `<div class="card">
                <strong>${escapeHtml(p.name)}</strong>
                <div class="price">${escapeHtml(p.price)}</div>
                <div class="trial">${escapeHtml(trialCopy)}</div>
                <div style="font-size:0.84rem;color:#cbd5e1;">Up to ${p.streams} concurrent stream(s) · Offline: ${p.offline ? 'Yes' : 'No'}</div>
                <button type="button" data-plan="${escapeHtml(p.id)}" data-trial="${p.trialDays}">
                  ${isNativeStore && p.id !== 'free' ? `Checkout via ${escapeHtml(this._billingProvider)}` : 'Select Plan'}
                </button>
              </div>`;
            })
            .join('')}
        </div>
        ${isNativeStore ? `<button type="button" class="restore" data-action="restore">Restore Store Purchases</button>` : ''}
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
        const planId = btn.getAttribute('data-plan') || '';
        const trialDays = Number(btn.getAttribute('data-trial') || 0);
        emitComponentEvent(this, 'sbc-plan-select', { planId });
        if (isNativeStore && planId !== 'free') {
          emitComponentEvent(this, 'sbc-iap-checkout', { planId, trialDays, provider: this._billingProvider });
        }
      });
    });

    root.querySelector('button[data-action="restore"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-iap-restore', { provider: this._billingProvider });
    });
  }
}
