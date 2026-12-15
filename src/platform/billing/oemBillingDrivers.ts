import type { OemStoreBridge } from './types.ts';
import type {
  ConsoleStoreSdkLike,
  TizenBillingApiLike,
  WebOsLunaServiceLike,
} from './oemDriverTypes.ts';

export type {
  ConsoleStoreSdkLike,
  TizenBillingApiLike,
  WebOsLunaServiceLike,
} from './oemDriverTypes.ts';

/** Samsung Tizen `webapis.billing` OEM checkout driver implementing `OemStoreBridge`. */
export function createTizenBillingDriver(options: {
  billingApi: TizenBillingApiLike;
  appId: string;
  countryCode?: string;
  customId?: string;
  serverType?: 'PRD' | 'DEV';
}): OemStoreBridge {
  const { billingApi, appId, countryCode = 'US', customId = 'user-1', serverType = 'PRD' } = options;
  const toErr = (e: unknown) => (e instanceof Error ? e : new Error(String(e)));

  const bridge: OemStoreBridge = {
    getProducts: (skus) =>
      new Promise((resolve, reject) => {
        billingApi.getProductsList(
          appId, countryCode, Math.max(10, skus.length), 1, '',
          (items) => resolve(items.map((i) => ({ sku: i.ItemID, priceDisplay: i.Price, currency: i.CurrencyID }))),
          (err) => reject(toErr(err)),
        );
      }),
    purchase: (sku) =>
      new Promise((resolve, reject) => {
        billingApi.buyItem(
          appId, serverType, JSON.stringify({ OrderItemID: sku, OrderCustomID: customId }),
          (res) => resolve({ transactionId: res.InvoiceID, cancelled: res.PayResult === 'CANCEL' }),
          (err) => reject(toErr(err)),
        );
      }),
    restorePurchases: () =>
      !billingApi.getUserPurchaseList
        ? Promise.resolve([])
        : new Promise((resolve, reject) => {
            billingApi.getUserPurchaseList?.(
              appId, customId, countryCode, 1, '',
              (items) => resolve(items.map((i) => ({ sku: i.ItemID, transactionId: i.InvoiceID }))),
              (err) => reject(toErr(err)),
            );
          }),
  };

  return Object.freeze(bridge);
}

/** LG webOS `luna://com.webos.service.iap` checkout driver implementing `OemStoreBridge`. */
export function createWebOsBillingDriver(options: {
  lunaService: WebOsLunaServiceLike;
  appId: string;
}): OemStoreBridge {
  const { lunaService, appId } = options;
  const call = (method: string, parameters: Record<string, unknown>) =>
    new Promise<Record<string, unknown>>((resolve, reject) => {
      lunaService.request('luna://com.webos.service.iap', {
        method,
        parameters: { appId, ...parameters },
        onSuccess: resolve,
        onFailure: (err) => reject(err instanceof Error ? err : new Error(String(err))),
      });
    });

  const bridge: OemStoreBridge = {
    async getProducts(skus) {
      const res = await call('getProductList', { productIds: [...skus] });
      const list = Array.isArray(res['products']) ? (res['products'] as Array<Record<string, unknown>>) : [];
      return list.map((p) => ({
        sku: String(p['productId'] ?? ''),
        priceDisplay: String(p['price'] ?? ''),
        currency: String(p['currency'] ?? 'USD'),
      }));
    },
    async purchase(sku) {
      const res = await call('requestPurchase', { productId: sku });
      return {
        transactionId: typeof res['purchaseId'] === 'string' ? res['purchaseId'] : undefined,
        cancelled: Boolean(res['cancelled']),
      };
    },
    async restorePurchases() {
      const res = await call('getPurchaseList', {});
      const list = Array.isArray(res['purchases']) ? (res['purchases'] as Array<Record<string, unknown>>) : [];
      return list.map((p) => ({ sku: String(p['productId'] ?? ''), transactionId: String(p['purchaseId'] ?? '') }));
    },
  };

  return Object.freeze(bridge);
}

/** PlayStation / Xbox Console Store SDK driver implementing `OemStoreBridge`. */
export function createConsoleStoreDriver(options: { storeSdk: ConsoleStoreSdkLike }): OemStoreBridge {
  const { storeSdk } = options;

  const bridge: OemStoreBridge = {
    async getProducts(skus) {
      const rows = await storeSdk.queryCatalog(skus);
      return rows.map((r) => ({ sku: r.sku, priceDisplay: r.formattedPrice, currency: r.currencyCode }));
    },
    async purchase(sku) {
      const res = await storeSdk.checkout(sku);
      return { transactionId: res.entitlementId, cancelled: Boolean(res.userCancelled) };
    },
    async restorePurchases() {
      const rows = await storeSdk.listEntitlements();
      return rows.map((r) => ({ sku: r.sku, transactionId: r.entitlementId }));
    },
  };

  return Object.freeze(bridge);
}
