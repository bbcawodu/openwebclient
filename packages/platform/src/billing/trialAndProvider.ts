import type { BillingProviderKind, TrialEligibilityResult } from './types.ts';

export function resolveBillingProvider(targetId: string): BillingProviderKind {
  switch (String(targetId || '').toLowerCase()) {
    case 'tizen':
      return 'tizen-checkout';
    case 'webos':
      return 'webos-store';
    case 'playstation':
      return 'playstation-store';
    case 'xbox':
      return 'xbox-store';
    default:
      return 'web-qr';
  }
}

export function evaluateTrialEligibility(input: {
  planId: string;
  trialDays: number;
  hasPriorSubscription?: boolean;
  hasRedeemedTrial?: boolean;
}): TrialEligibilityResult {
  if (!input.trialDays || input.trialDays <= 0) {
    return { eligible: false, trialDays: 0, reason: 'Plan does not include a free trial' };
  }
  if (input.hasRedeemedTrial) {
    return { eligible: false, trialDays: 0, reason: 'Free trial already redeemed on this account' };
  }
  if (input.hasPriorSubscription) {
    return { eligible: false, trialDays: 0, reason: 'Returning subscribers are billed immediately' };
  }

  return {
    eligible: true,
    trialDays: input.trialDays,
    reason: `Eligible for ${input.trialDays}-day free trial`,
  };
}
