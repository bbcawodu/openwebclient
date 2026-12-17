import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  COMPONENT_REGISTRY,
  PROFILE_AVATARS,
  PROFILE_BACKDROPS,
  compareSemver,
  computeProfileDowngradePlan,
  createClientRouter,
  createDeepLinkCoordinator,
  createEventBus,
  createIapBillingAdapter,
  createPageStateSaver,
  evaluateComplianceGate,
  resolveBillingProvider,
} from '../../../../dist-lib/index.js';

describe('P1 Production Gaps — Compliance, Deep-Links, Page State, OEM IAP & Multi-Profile', () => {
  it('evaluates lifecycle & compliance gates in strict priority order (force-update -> session-expired -> tos -> onboarding)', () => {
    assert.equal(compareSemver('1.2.3', '1.2.4'), -1);
    assert.equal(compareSemver('2.0.0', '1.9.9'), 1);
    assert.equal(compareSemver('v1.5.0-rc1', '1.5.0'), 0);

    const forceUpdate = evaluateComplianceGate({
      currentVersion: '1.1.0',
      minSupportedVersion: '1.2.0',
      sessionExpired: true,
      requiredTosVersion: '2026-01',
      acceptedTosVersion: null,
    });
    assert.equal(forceUpdate.blocked, true);
    assert.equal(forceUpdate.gate, 'force-update');
    assert.equal(forceUpdate.route, '/force-update');

    const expired = evaluateComplianceGate({
      currentVersion: '1.3.0',
      minSupportedVersion: '1.2.0',
      sessionExpired: true,
      requiredTosVersion: '2026-01',
    });
    assert.equal(expired.gate, 'session-expired');
    assert.equal(expired.route, '/session-expired');

    const tos = evaluateComplianceGate({
      currentVersion: '1.3.0',
      minSupportedVersion: '1.2.0',
      requiredTosVersion: '2026-01',
      acceptedTosVersion: '2025-06',
    });
    assert.equal(tos.gate, 'tos');
    assert.equal(tos.route, '/tos');

    const onboarding = evaluateComplianceGate({
      currentVersion: '1.3.0',
      minSupportedVersion: '1.2.0',
      requiredTosVersion: '2026-01',
      acceptedTosVersion: '2026-01',
      onboardingEnabled: true,
      onboardingCompleted: false,
    });
    assert.equal(onboarding.gate, 'onboarding');
    assert.equal(onboarding.route, '/onboarding');

    const clear = evaluateComplianceGate({
      currentVersion: '1.3.0',
      minSupportedVersion: '1.2.0',
      requiredTosVersion: '2026-01',
      acceptedTosVersion: '2026-01',
      onboardingEnabled: true,
      onboardingCompleted: true,
    });
    assert.equal(clear.blocked, false);
    assert.equal(clear.gate, null);
  });

  it('captures cold-start deep-links, intercepts through auth/profile/maturity gates, and resumes exact destination', () => {
    const bus = createEventBus();
    const events: Array<[string, unknown]> = [];
    const readTargetPath = (value: unknown): unknown =>
      value && typeof value === 'object' ? Reflect.get(value, 'targetPath') : undefined;
    bus.on('deeplink:captured', (e) => events.push(['captured', readTargetPath(e)]));
    bus.on('deeplink:resumed', (e) => events.push(['resumed', readTargetPath(e)]));

    const router = createClientRouter({
      routes: [
        { path: '/', view: 'home' },
        { path: '/auth', view: 'auth' },
        { path: '/profiles', view: 'profiles' },
        { path: '/tos', view: 'tos' },
        { path: '/watch/:id', view: 'player' },
      ],
      eventBus: bus,
      runtimeGlobal: { location: { protocol: 'https:', pathname: '/' } },
    });

    const coordinator = createDeepLinkCoordinator({ eventBus: bus });
    assert.equal(coordinator.capture('/auth'), null);
    assert.equal(coordinator.capture('/watch/ep-42?t=120')?.targetPath, '/watch/ep-42?t=120');

    // Step 1: Blocked by TOS first
    assert.equal(
      coordinator.applyToRouter(router, { tosRequired: true, authenticated: false }),
      '/tos',
    );
    assert.equal(router.getCurrent().path, '/tos');

    // Step 2: TOS cleared, now blocked by auth
    assert.equal(
      coordinator.applyToRouter(router, { tosRequired: false, authenticated: false }),
      '/auth',
    );
    assert.equal(router.getCurrent().path, '/auth');

    // Step 3: Auth cleared, blocked by maturity PIN gate
    assert.equal(
      coordinator.applyToRouter(router, {
        authenticated: true,
        profileSelected: true,
        requiresMaturity: true,
        maturityUnlocked: false,
      }),
      '/profiles?gate=maturity',
    );

    // Step 4: All gates cleared -> resumes exact deep-link with query params
    assert.equal(
      coordinator.applyToRouter(router, {
        authenticated: true,
        profileSelected: true,
        requiresMaturity: true,
        maturityUnlocked: true,
      }),
      '/watch/ep-42?t=120',
    );
    assert.equal(router.getCurrent().path, '/watch/ep-42');
    assert.equal(router.getCurrent().query.t, '120');
    assert.equal(coordinator.getPending(), null);
    assert.deepEqual(events, [
      ['captured', '/watch/ep-42?t=120'],
      ['resumed', '/watch/ep-42?t=120'],
    ]);
  });

  it('saves and restores per-route scroll offsets, rail indices, and spatial focus with bounded LRU eviction', () => {
    const saver = createPageStateSaver({ maxEntries: 2 });
    saver.save('/browse', { scrollTop: 420, focusedId: 'card-7', railIndices: { trending: 4 } });
    saver.save('/search', { scrollTop: 80, focusedId: 'search-2' });
    // Refresh /browse so /search becomes LRU
    const browse = saver.restore('/browse');
    assert.equal(browse?.scrollTop, 420);
    assert.equal(browse?.railIndices.trending, 4);

    saver.save('/watchlist', { scrollTop: 150, focusedId: 'wl-1' });
    assert.equal(saver.size(), 2);
    assert.equal(saver.restore('/search'), null);

    let focused = false;
    const container = {
      scrollTop: 0,
      scrollLeft: 0,
      querySelector(sel: string) {
        return sel === '#card-7'
          ? { focus() { focused = true; } }
          : null;
      },
    };
    saver.applyToContainer('/browse', container);
    assert.equal(container.scrollTop, 420);
    assert.equal(focused, true);
  });

  it('supports OEM IAP billing providers, trial eligibility checks, native checkout & purchase restoration', async () => {
    assert.equal(resolveBillingProvider('tizen'), 'tizen-checkout');
    assert.equal(resolveBillingProvider('webos'), 'webos-store');
    assert.equal(resolveBillingProvider('playstation'), 'playstation-store');
    assert.equal(resolveBillingProvider('xbox'), 'xbox-store');
    assert.equal(resolveBillingProvider('desktop-web'), 'web-qr');

    const purchasedSkus: string[] = [];
    const tizenBilling = createIapBillingAdapter({
      targetId: 'tizen',
      oemBridge: {
        async getProducts(skus) {
          return skus.map((sku) => ({ sku, priceDisplay: '$11.99', currency: 'USD' }));
        },
        async purchase(sku) {
          purchasedSkus.push(sku);
          return { transactionId: 'tizen-tx-99' };
        },
        async restorePurchases() {
          return [{ sku: 'openclient.plan.tizen-checkout.premium', transactionId: 'tizen-tx-99' }];
        },
      },
    });

    assert.equal(tizenBilling.supportsNativeCheckout, true);
    const eligible = tizenBilling.checkTrialEligibility({ planId: 'premium', trialDays: 14 });
    assert.equal(eligible.eligible, true);
    const ineligible = tizenBilling.checkTrialEligibility({
      planId: 'premium',
      trialDays: 14,
      hasRedeemedTrial: true,
    });
    assert.equal(ineligible.eligible, false);

    const products = await tizenBilling.listProducts([
      { id: 'premium', price: '$11.99/mo', trialDays: 14 },
    ]);
    assert.equal(products[0]?.sku, 'openclient.plan.tizen-checkout.premium');

    const receipt = await tizenBilling.purchasePlan({ planId: 'premium', trialDays: 14 });
    assert.equal(receipt.ok, true);
    assert.equal(receipt.transactionId, 'tizen-tx-99');
    assert.equal(receipt.trialApplied, true);
    assert.deepEqual(purchasedSkus, ['openclient.plan.tizen-checkout.premium']);

    const restored = await tizenBilling.restorePurchases();
    assert.equal(restored.length, 1);

    // Unavailable OEM store returns graceful structured error
    const missingBridge = createIapBillingAdapter({ targetId: 'webos', oemBridge: null });
    const failed = await missingBridge.purchasePlan({ planId: 'standard', trialDays: 7 });
    assert.equal(failed.ok, false);
    assert.equal(failed.errorCode, 'OEM_STORE_UNAVAILABLE');
  });

  it('provides unbranded multi-profile assets, downgrade pruning math, and registers all 31 Web Components', () => {
    assert.ok(PROFILE_AVATARS.length >= 5);
    assert.ok(PROFILE_BACKDROPS.length >= 4);

    const downgrade = computeProfileDowngradePlan(
      [
        { id: 'p-1', isPrimary: true },
        { id: 'p-2' },
        { id: 'p-3' },
      ],
      1,
    );
    assert.equal(downgrade.overLimit, true);
    assert.equal(downgrade.excessCount, 2);
    assert.deepEqual(downgrade.removableIds, ['p-2', 'p-3']);

    assert.ok(Object.keys(COMPONENT_REGISTRY).length >= 31);
    assert.ok('sbc-compliance-gate' in COMPONENT_REGISTRY);
    assert.ok('sbc-onboarding-splash' in COMPONENT_REGISTRY);
    assert.ok('sbc-profile-customization' in COMPONENT_REGISTRY);
  });
});
