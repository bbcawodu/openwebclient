/** Structural subset of Samsung Tizen `webapis.billing` callback-based IAP API. */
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

/** Structural subset of LG webOS `webOS.service.request` Luna bus client for IAP calls. */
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

/** Promise-based PlayStation/Xbox console store SDK surface wrapped by `createConsoleStoreDriver`. */
export interface ConsoleStoreSdkLike {
  queryCatalog(skus: ReadonlyArray<string>): Promise<ReadonlyArray<{ sku: string; formattedPrice?: string; currencyCode?: string }>>;
  checkout(sku: string): Promise<{ entitlementId?: string; userCancelled?: boolean }>;
  listEntitlements(): Promise<ReadonlyArray<{ sku: string; entitlementId: string }>>;
}
