import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  FetchDeviceInfoStatus,
  createConsoleStoreDriver,
  createEventBus,
  createFeatureFlags,
  createOemNetworkListener,
  createRemoteFeatureFlagSync,
  createTizenBillingDriver,
  createTtsEngine,
  createWebOsBillingDriver,
  initialDeviceInfoState,
  installAutomationBridge,
  selectClientClass,
  selectDRMs,
  selectDeviceContext,
  selectDeviceInfo,
  selectExitAppCallback,
  selectFetchDeviceInfoStatus,
  selectIsAnOldDevice,
  selectIsFetchDeviceInfoDone,
  selectIsNativeKeyboardPresent,
  selectIsTTSEnabled,
  selectLoadDeviceScripts,
  selectPlaybackProfile,
  selectRequiresVirtualKeyboard,
  selectSafeAreaInsetPx,
  selectSpeakUsingTTS,
  selectTargetId,
  selectVideoCapabilityProfile,
} from '../../../../dist-lib/index.js';
import { loadDeviceScripts as loadDefaultDeviceScripts } from '@openwebclient/platform/supportedDevices/default/loadDeviceScripts';
import { createTizenExitAppCallback } from '@openwebclient/platform/supportedDevices/tizen/exitAppCallback';

describe('OEM Billing Drivers (Tizen, webOS, Console Store)', () => {
  describe('createTizenBillingDriver', () => {
    it('should query catalog, purchase, restore purchases, and reject with Error on OEM failure callbacks', async () => {
      let shouldFail = false;
      const driver = createTizenBillingDriver({
        appId: 'app-tizen',
        billingApi: {
          getProductsList(_app, _cc, _ps, _pn, _t, ok, fail) {
            if (shouldFail) return fail('TIZEN_ERR');
            ok([{ ItemID: 'pro-mo', Price: '$9.99', CurrencyID: 'USD' }]);
          },
          buyItem(_app, _srv, _payload, ok, fail) {
            if (shouldFail) return fail(new Error('BUY_FAIL'));
            ok({ InvoiceID: 'inv-1', PayResult: 'SUCCESS' });
          },
          getUserPurchaseList(_app, _uid, _cc, _pn, _t, ok, fail) {
            if (shouldFail) return fail('RESTORE_ERR');
            ok([{ ItemID: 'pro-mo', InvoiceID: 'inv-1' }]);
          },
        },
      });

      assert.ok(driver.getProducts && driver.purchase && driver.restorePurchases);
      const { getProducts, purchase, restorePurchases } = driver;
      const products = await getProducts(['pro-mo']);
      assert.deepEqual(products, [{ sku: 'pro-mo', priceDisplay: '$9.99', currency: 'USD' }]);
      assert.deepEqual(await purchase('pro-mo'), { transactionId: 'inv-1', cancelled: false });
      assert.deepEqual(await restorePurchases(), [{ sku: 'pro-mo', transactionId: 'inv-1' }]);

      shouldFail = true;
      await assert.rejects(() => getProducts(['pro-mo']), /TIZEN_ERR/);
      await assert.rejects(() => purchase('pro-mo'), /BUY_FAIL/);
      await assert.rejects(() => restorePurchases(), /RESTORE_ERR/);

      const withoutRestore = createTizenBillingDriver({
        appId: 'app-tizen',
        billingApi: { getProductsList() {}, buyItem() {} },
      });
      assert.ok(withoutRestore.restorePurchases);
      assert.deepEqual(await withoutRestore.restorePurchases(), []);
    });
  });

  describe('createWebOsBillingDriver', () => {
    it('should map Luna IAP service product list, purchase, restore, and failure callbacks', async () => {
      let failNext = false;
      const driver = createWebOsBillingDriver({
        appId: 'com.openclient.tv',
        lunaService: {
          request(_uri, opts) {
            if (failNext) return opts.onFailure('LUNA_TIMEOUT');
            if (opts.method === 'getProductList') {
              return opts.onSuccess({ products: [{ productId: 'plus', price: '$7.99', currency: 'USD' }] });
            }
            if (opts.method === 'requestPurchase') {
              return opts.onSuccess({ purchaseId: 'lg-tx-1', cancelled: false });
            }
            return opts.onSuccess({ purchases: [{ productId: 'plus', purchaseId: 'lg-tx-1' }] });
          },
        },
      });

      assert.ok(driver.getProducts && driver.purchase && driver.restorePurchases);
      const { getProducts, purchase, restorePurchases } = driver;
      assert.deepEqual(await getProducts(['plus']), [{ sku: 'plus', priceDisplay: '$7.99', currency: 'USD' }]);
      assert.deepEqual(await purchase('plus'), { transactionId: 'lg-tx-1', cancelled: false });
      assert.deepEqual(await restorePurchases(), [{ sku: 'plus', transactionId: 'lg-tx-1' }]);

      failNext = true;
      await assert.rejects(() => purchase('plus'), /LUNA_TIMEOUT/);
    });
  });

  describe('createConsoleStoreDriver', () => {
    it('should bridge console catalog queries, checkout, and entitlements', async () => {
      const driver = createConsoleStoreDriver({
        storeSdk: {
          async queryCatalog() {
            return [{ sku: 'ultra', formattedPrice: '$14.99', currencyCode: 'USD' }];
          },
          async checkout() {
            return { entitlementId: 'ent-9', userCancelled: true };
          },
          async listEntitlements() {
            return [{ sku: 'ultra', entitlementId: 'ent-9' }];
          },
        },
      });

      assert.ok(driver.getProducts && driver.purchase && driver.restorePurchases);
      assert.deepEqual(await driver.getProducts(['ultra']), [{ sku: 'ultra', priceDisplay: '$14.99', currency: 'USD' }]);
      assert.deepEqual(await driver.purchase('ultra'), { transactionId: 'ent-9', cancelled: true });
      assert.deepEqual(await driver.restorePurchases(), [{ sku: 'ultra', transactionId: 'ent-9' }]);
    });
  });
});

describe('Platform Selectors, Initial State, Tizen Exit & Automation Bridge', () => {
  describe('deviceInfo selectors and initialDeviceInfoState callbacks', () => {
    it('should evaluate every deviceInfo selector with safe fallbacks and invoke default lifecycle hooks', async () => {
      const ctx = initialDeviceInfoState.deviceContext;
      assert.equal(ctx.exitAppCallback().exited, false);
      assert.equal(ctx.keepScreenAwakeCallback()(), undefined);
      assert.equal(typeof ctx.lifecycle.isOnline(), 'boolean');
      ctx.onLoggedInCallback();
      ctx.onLoggedOutCallback();
      ctx.speakUsingTTS('hello');
      await ctx.loadDeviceScripts();
      await loadDefaultDeviceScripts();

      const loadingState = { deviceInfo: { deviceContext: ctx, fetchDeviceInfoStatus: FetchDeviceInfoStatus.LOADING } };
      const doneState = { deviceInfo: { deviceContext: ctx, fetchDeviceInfoStatus: FetchDeviceInfoStatus.SUCCEEDED } };

      assert.equal(selectDeviceInfo(null).fetchDeviceInfoStatus, FetchDeviceInfoStatus.IDLE);
      assert.equal(selectDeviceContext(doneState).targetId, 'desktop-web');
      assert.equal(selectTargetId(doneState), 'desktop-web');
      assert.equal(selectClientClass(doneState), ctx.clientClass);
      assert.ok(selectVideoCapabilityProfile(doneState));
      assert.ok(selectPlaybackProfile(doneState));
      assert.equal(selectIsAnOldDevice(doneState), false);
      assert.equal(selectIsTTSEnabled(doneState), false);
      assert.equal(selectIsNativeKeyboardPresent(doneState), true);
      assert.equal(selectRequiresVirtualKeyboard(doneState), false);
      assert.equal(selectSafeAreaInsetPx(doneState), 0);
      assert.ok(selectDRMs(doneState).length >= 1);
      assert.equal(typeof selectExitAppCallback(doneState), 'function');
      assert.equal(typeof selectSpeakUsingTTS(doneState), 'function');
      assert.equal(typeof selectLoadDeviceScripts(doneState), 'function');
      assert.equal(selectFetchDeviceInfoStatus(loadingState), FetchDeviceInfoStatus.LOADING);
      assert.equal(selectIsFetchDeviceInfoDone(loadingState), false);
      assert.equal(selectIsFetchDeviceInfoDone(doneState), true);
    });
  });

  describe('createTizenExitAppCallback', () => {
    it('should invoke tizen.application.getCurrentApplication().exit() and degrade cleanly when unavailable or throwing', () => {
      let exitedCount = 0;
      const okExit = createTizenExitAppCallback({
        tizen: { application: { getCurrentApplication: () => ({ exit: () => { exitedCount += 1; } }) } },
      });
      assert.equal(okExit().exited, true);
      assert.equal(exitedCount, 1);

      const missingExit = createTizenExitAppCallback({});
      assert.equal(missingExit().exited, false);

      const throwingExit = createTizenExitAppCallback({
        tizen: { application: { getCurrentApplication: () => { throw new Error('boom'); } } },
      });
      assert.equal(throwingExit().exited, false);
    });
  });

  describe('installAutomationBridge & createRemoteFeatureFlagSync', () => {
    it('should expose diagnostics snapshot on runtimeGlobal and remove it on uninstall', () => {
      const host: Record<string, unknown> = {};
      const disabled = installAutomationBridge({
        enabled: false,
        runtimeGlobal: host,
        target: {
          getRoute: () => '/',
          getFocusedId: () => null,
          getPlaybackMetrics: () => ({}),
          getFeatureFlags: () => ({}),
          dispatchRemoteKey: () => null,
        },
      });
      assert.equal(disabled.api, null);
      disabled.uninstall();

      const installed = installAutomationBridge({
        runtimeGlobal: host,
        target: {
          getRoute: () => '/watch/1',
          getFocusedId: () => 'btn-play',
          getPlaybackMetrics: () => ({ bitrateKbps: 5000 }),
          getFeatureFlags: () => ({ hdr: true }),
          dispatchRemoteKey: (k, c) => `${k}:${c}`,
        },
      });
      assert.ok(installed.api);
      assert.equal(installed.api.getRoute(), '/watch/1');
      assert.equal(installed.api.getFocusedId(), 'btn-play');
      assert.deepEqual(installed.api.getPlaybackMetrics(), { bitrateKbps: 5000 });
      assert.deepEqual(installed.api.getFeatureFlags(), { hdr: true });
      assert.equal(installed.api.dispatchRemoteKey('Enter', 13), 'Enter:13');
      assert.equal(installed.api.getDiagnosticsSnapshot().route, '/watch/1');
      installed.uninstall();
      assert.equal(host.__OPENCLIENT_AUTOMATION__, undefined);
    });

    it('should cache within TTL, honor notModified 304 responses, and fall back when fetcher throws', async () => {
      let nowMs = 1000;
      const bus = createEventBus();
      const flags = createFeatureFlags({ defaults: { newUi: false } });
      let mode = 'remote';
      const syncer = createRemoteFeatureFlagSync({
        featureFlags: flags,
        eventBus: bus,
        ttlMs: 5000,
        now: () => nowMs,
        fetcher: async () => {
          if (mode === '304') return { flags: {}, notModified: true, etag: 'v2' };
          if (mode === 'err') throw new Error('network down');
          return { flags: { newUi: true }, etag: 'v1' };
        },
      });

      const first = await syncer.sync();
      assert.equal(first.source, 'remote');
      assert.equal(first.updated, true);
      assert.equal(syncer.getLastSyncAt(), 1000);

      const cached = await syncer.sync();
      assert.equal(cached.source, 'cache');

      nowMs += 6000;
      mode = '304';
      const notMod = await syncer.sync();
      assert.equal(notMod.source, 'cache');

      mode = 'err';
      const fb = await syncer.sync({ force: true });
      assert.equal(fb.source, 'fallback');
      assert.equal(fb.updated, false);
    });
  });

  describe('createOemNetworkListener & createTtsEngine', () => {
    it('should bridge browser online/offline events and Samsung WebAPI network codes cleanly', () => {
      const bus = createEventBus();
      const changes: boolean[] = [];
      const winListeners = new Map<string, () => void>();
      const browserNet = createOemNetworkListener({
        eventBus: bus,
        onChange: (v) => changes.push(v),
        runtimeGlobal: {
          navigator: { onLine: true },
          addEventListener: (t, fn) => winListeners.set(t, fn),
          removeEventListener: (t) => winListeners.delete(t),
        },
      });
      assert.equal(browserNet.source, 'browser-navigator');
      const stopBrowser = browserNet.start();
      winListeners.get('offline')?.();
      winListeners.get('offline')?.();
      winListeners.get('online')?.();
      assert.deepEqual(changes, [false, true]);
      stopBrowser();
      assert.equal(winListeners.size, 0);

      let invokeSamsung: (state: number) => void = () => {
        assert.fail('Samsung network listener was not registered');
      };
      let removedId: number | null = null;
      const samsungNet = createOemNetworkListener({
        samsungNetworkApi: {
          isConnectedToGateway: () => true,
          addNetworkStateChangeListener: (cb) => { invokeSamsung = cb; return 42; },
          removeNetworkStateChangeListener: (id) => { removedId = id; },
        },
      });
      assert.equal(samsungNet.source, 'samsung-webapis');
      samsungNet.start();
      invokeSamsung(5);
      assert.equal(samsungNet.isOnline(), false);
      invokeSamsung(4);
      assert.equal(samsungNet.isOnline(), true);
      samsungNet.stop();
      assert.equal(removedId, 42);
    });

    it('should route TTS announcements across OEM bridge, speechSynthesis, and noop modes with disable guard', () => {
      const noop = createTtsEngine({ enabled: true });
      assert.equal(noop.backend, 'noop');
      assert.equal(noop.speak('   '), false);
      assert.equal(noop.speak('Hello'), false);
      assert.deepEqual(noop.getHistory(), ['Hello']);

      const synthCalls: Array<string[]> = [];
      const synthTts = createTtsEngine({
        speechSynthesis: {
          speak: (u) => synthCalls.push(['speak', u.text]),
          cancel: () => synthCalls.push(['cancel']),
        },
      });
      assert.equal(synthTts.backend, 'speech-synthesis');
      assert.equal(synthTts.speak('Episode 1', { interrupt: true }), true);
      synthTts.setEnabled(false);
      assert.equal(synthTts.isEnabled(), false);
      assert.equal(synthTts.speak('Ignored'), false);
      assert.ok(synthCalls.some((c) => c[0] === 'speak' && c[1] === 'Episode 1'));

      const oemCalls: Array<string[]> = [];
      const oemTts = createTtsEngine({
        oemSpeak: (txt) => oemCalls.push(['speak', txt]),
        oemCancel: () => oemCalls.push(['cancel']),
      });
      assert.equal(oemTts.backend, 'oem-bridge');
      assert.equal(oemTts.speak('Menu', { interrupt: false }), true);
      oemTts.stop();
      assert.deepEqual(oemCalls, [['speak', 'Menu'], ['cancel']]);
    });
  });
});
