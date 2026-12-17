import { renderQrSvg } from '@openwebclient/core/qrSvg';
import type { BillingProviderKind } from '@openwebclient/platform/billing/index';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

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

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.wrap{display:grid;gap:1rem;font-family:var(--sbc-font-sans);color:var(--sbc-text)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:.75rem}
.card,.qr-row{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1rem}
.card{display:grid;gap:.45rem}
.trial{color:var(--sbc-primary);font-size:.78rem;font-weight:700}
.price{font-size:1.25rem;font-weight:700;font-variant-numeric:tabular-nums}
.sub{font-size:.84rem;color:var(--sbc-text-secondary)}
.muted{color:var(--sbc-text-muted);font-size:.84rem;margin-top:.25rem}
button{margin-top:.35rem;padding:.5rem .85rem;border-radius:8px;border:none;background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);font-weight:700;cursor:pointer}
.restore{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);width:fit-content}
.qr-row{display:flex;gap:1rem;align-items:center}
</style><div class="wrap"><div class="grid">${plans.map((p) => {
      const trialCopy = p.trialDays <= 0 ? 'Always free' : this._trialEligible ? `${p.trialDays}-day free trial` : 'Trial already used · billed immediately';
      return `<div class="card"><strong>${escapeHtml(p.name)}</strong><div class="price">${escapeHtml(p.price)}</div><div class="trial">${escapeHtml(trialCopy)}</div><div class="sub">Up to ${p.streams} concurrent stream(s) · Offline: ${p.offline ? 'Yes' : 'No'}</div><button type="button" data-plan="${escapeHtml(p.id)}" data-trial="${p.trialDays}">${isNativeStore && p.id !== 'free' ? `Checkout via ${escapeHtml(this._billingProvider)}` : 'Select Plan'}</button></div>`;
    }).join('')}</div>${isNativeStore ? '<button type="button" class="restore" data-action="restore">Restore Store Purchases</button>' : ''}<div class="qr-row"><div>${qrSvg}</div><div><strong>Upgrade from Mobile or Desktop Browser</strong><div class="muted">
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
