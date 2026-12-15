import type { OemStoreBridge } from './types.ts';

export interface TizenBillingApiLike {
  getProductsList(
    appId: string,
    countryCode: string,
    pageSize: number,
    pageNumber: number,
    checkValue: string,
    onSuccess: (items: ReadonlyArray<{ ItemID: string; Price?: string; CurrencyID?: string }>) => void,
    onError: (err: unknown) => void,
  ): void;
  buyItem(
    appId: string,
    serverType: string,
    detailJson: string,
    onSuccess: (result: { PayResult?: string; InvoiceID?: string }) => void,
    onError: (err: unknown) => void,
  ): void;
  getUserPurchaseList?(
    appId: string,
    customId: string,
    countryCode: string,
    pageNumber: number,
    checkValue: string,
    onSuccess: (items: ReadonlyArray<{ ItemID: string; InvoiceID: string }>) => void,
    onError: (err: unknown) => void,
  ): void;
}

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

export interface WebOsLunaServiceLike {
  request(
    uri: string,
    params: {
      method: string;
      parameters?: Record<string, unknown>;
      onSuccess: (res: Record<string, unknown>) => void;
      onFailure: (err: unknown) => void;
    },
  ): void;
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

export interface ConsoleStoreSdkLike {
  queryCatalog(skus: ReadonlyArray<string>): Promise<ReadonlyArray<{ sku: string; formattedPrice?: string; currencyCode?: string }>>;
  checkout(sku: string): Promise<{ entitlementId?: string; userCancelled?: boolean }>;
  listEntitlements(): Promise<ReadonlyArray<{ sku: string; entitlementId: string }>>;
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
