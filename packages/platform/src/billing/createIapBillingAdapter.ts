import type {
  BillingProduct,
  IapBillingAdapter,
  OemStoreBridge,
  PurchaseReceipt,
} from './types.ts';
import {
  evaluateTrialEligibility,
  resolveBillingProvider,
} from './trialAndProvider.ts';

export { resolveBillingProvider };

/** Configuration for wiring an OEM or web-QR subscription billing adapter. */
export interface CreateIapBillingAdapterOptions {
  targetId: string;
  skuPrefix?: string;
  currency?: string;
  oemBridge?: OemStoreBridge | null;
  now?: () => number;
}

/**
 * Dependency-injected OEM In-App Purchase & subscription checkout adapter.
 * Routes Smart TV / console purchases through injected OEM bridges (Tizen Checkout,
 * webOS Store, PlayStation/Xbox Store) and falls back cleanly to QR/web checkout.
 */
export function createIapBillingAdapter({
  targetId,
  skuPrefix = 'openclient.plan',
  currency = 'USD',
  oemBridge = null,
  now = () => Date.now(),
}: CreateIapBillingAdapterOptions): IapBillingAdapter {
  const provider = resolveBillingProvider(targetId);
  const supportsNativeCheckout = provider !== 'web-qr';
  const toSku = (planId: string): string => `${skuPrefix}.${provider}.${planId}`;

  async function listProducts(
    plans: ReadonlyArray<{ id: string; price: string; trialDays: number }>,
  ): Promise<BillingProduct[]> {
    const skus = plans.map((p) => toSku(p.id));
    const storeOverrides = oemBridge?.getProducts ? await oemBridge.getProducts(skus) : [];
    const bySku = new Map(storeOverrides.map((item) => [item.sku, item]));

    return plans.map((plan) => {
      const sku = toSku(plan.id);
      const override = bySku.get(sku);
      return {
        planId: plan.id,
        sku,
        priceDisplay: override?.priceDisplay || plan.price,
        currency: override?.currency || currency,
        trialDays: plan.trialDays,
      };
    });
  }

  async function purchasePlan(input: {
    planId: string;
    trialDays?: number;
    hasPriorSubscription?: boolean;
    hasRedeemedTrial?: boolean;
  }): Promise<PurchaseReceipt> {
    const sku = toSku(input.planId);
    const trial = evaluateTrialEligibility({
      planId: input.planId,
      trialDays: input.trialDays ?? 0,
      hasPriorSubscription: input.hasPriorSubscription,
      hasRedeemedTrial: input.hasRedeemedTrial,
    });

    if (!supportsNativeCheckout) {
      return {
        ok: true, provider, planId: input.planId, sku,
        transactionId: `web-qr-${now()}`, trialApplied: trial.eligible,
      };
    }
    if (!oemBridge?.purchase) {
      return {
        ok: false, provider, planId: input.planId, sku,
        transactionId: null, trialApplied: false, errorCode: 'OEM_STORE_UNAVAILABLE',
      };
    }

    const res = await oemBridge.purchase(sku);
    if (res.cancelled) {
      return {
        ok: false, provider, planId: input.planId, sku,
        transactionId: null, trialApplied: false, cancelled: true, errorCode: 'PURCHASE_CANCELLED',
      };
    }
    return {
      ok: true, provider, planId: input.planId, sku,
      transactionId: res.transactionId || `${provider}-${now()}`, trialApplied: trial.eligible,
    };
  }

  return Object.freeze({
    provider,
    supportsNativeCheckout,
    checkTrialEligibility: evaluateTrialEligibility,
    listProducts,
    purchasePlan,
    restorePurchases: async () => (oemBridge?.restorePurchases ? oemBridge.restorePurchases() : []),
  });
}
