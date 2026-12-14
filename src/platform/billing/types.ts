export type BillingProviderKind =
  | 'tizen-checkout'
  | 'webos-store'
  | 'playstation-store'
  | 'xbox-store'
  | 'web-qr';

export interface BillingProduct {
  planId: string;
  sku: string;
  priceDisplay: string;
  currency: string;
  trialDays: number;
}

export interface TrialEligibilityResult {
  eligible: boolean;
  trialDays: number;
  reason: string;
}

export interface PurchaseReceipt {
  ok: boolean;
  provider: BillingProviderKind;
  planId: string;
  sku: string;
  transactionId: string | null;
  trialApplied: boolean;
  cancelled?: boolean;
  errorCode?: string;
}

export interface OemStoreBridge {
  getProducts?(skus: ReadonlyArray<string>): Promise<ReadonlyArray<{ sku: string; priceDisplay?: string; currency?: string }>>;
  purchase?(sku: string): Promise<{ transactionId?: string; cancelled?: boolean }>;
  restorePurchases?(): Promise<ReadonlyArray<{ sku: string; transactionId: string }>>;
}

export interface IapBillingAdapter {
  readonly provider: BillingProviderKind;
  readonly supportsNativeCheckout: boolean;
  checkTrialEligibility(input: {
    planId: string;
    trialDays: number;
    hasPriorSubscription?: boolean;
    hasRedeemedTrial?: boolean;
  }): TrialEligibilityResult;
  listProducts(plans: ReadonlyArray<{ id: string; price: string; trialDays: number }>): Promise<BillingProduct[]>;
  purchasePlan(input: {
    planId: string;
    trialDays?: number;
    hasPriorSubscription?: boolean;
    hasRedeemedTrial?: boolean;
  }): Promise<PurchaseReceipt>;
  restorePurchases(): Promise<ReadonlyArray<{ sku: string; transactionId: string }>>;
}
