/** Structural contract for an injected Google IMA `AdsLoader` instance. */
export interface ImaAdsLoaderLike {
  requestAds(request: { adTagUrl: string; linearAdSlotWidth?: number; linearAdSlotHeight?: number }): void;
  destroy?(): void;
}

/** Adapter routing ad tag requests to Google IMA or the clean-room fallback. */
export interface ImaSdkAdapter {
  readonly mode: 'google-ima' | 'clean-room-fallback';
  requestAdTag(adTagUrl: string, dimensions?: { width?: number; height?: number }): { requested: boolean; mode: string };
  destroy(): void;
}

/** Dependency-injected Google IMA SDK bridge with clean-room VAST/VMAP fallback. */
export function createImaSdkAdapter(options: { adsLoader?: ImaAdsLoaderLike | null } = {}): ImaSdkAdapter {
  const { adsLoader = null } = options;
  return Object.freeze({
    mode: adsLoader ? 'google-ima' : 'clean-room-fallback',
    requestAdTag(adTagUrl: string, dimensions: { width?: number; height?: number } = {}) {
      if (!adTagUrl.trim()) return { requested: false, mode: adsLoader ? 'google-ima' : 'clean-room-fallback' };
      if (adsLoader) {
        adsLoader.requestAds({
          adTagUrl,
          linearAdSlotWidth: dimensions.width ?? 1280,
          linearAdSlotHeight: dimensions.height ?? 720,
        });
        return { requested: true, mode: 'google-ima' };
      }
      return { requested: true, mode: 'clean-room-fallback' };
    },
    destroy() {
      adsLoader?.destroy?.();
    },
  });
}

/** Structural contract for an injected IAB OMID verification session client. */
export interface OmidSessionClientLike {
  startSession(config: { partnerName: string; partnerVersion: string; contentUrl?: string }): void;
  recordImpression(): void;
  recordQuartile(quartile: 'start' | 'firstQuartile' | 'midpoint' | 'thirdQuartile' | 'complete'): void;
  finishSession(): void;
}

/** Adapter tracking OMID ad viewability lifecycle events and quartile beacons. */
export interface OmidViewabilityAdapter {
  readonly active: boolean;
  start(contentUrl?: string): void;
  impression(): void;
  quartile(q: 'start' | 'firstQuartile' | 'midpoint' | 'thirdQuartile' | 'complete'): void;
  finish(): void;
  getEvents(): ReadonlyArray<string>;
}

/** Dependency-injected IAB OMID viewability verification session adapter. */
export function createOmidViewabilityAdapter(options: {
  client?: OmidSessionClientLike | null;
  partnerName?: string;
  partnerVersion?: string;
} = {}): OmidViewabilityAdapter {
  const { client = null, partnerName = 'OpenClient', partnerVersion = '1.0.0' } = options;
  let active = false;
  const events: string[] = [];

  return Object.freeze({
    get active() { return active; },
    start(contentUrl?: string) {
      active = true;
      events.push('session:start');
      client?.startSession({ partnerName, partnerVersion, contentUrl });
    },
    impression() {
      if (!active) return;
      events.push('impression');
      client?.recordImpression();
    },
    quartile(q: 'start' | 'firstQuartile' | 'midpoint' | 'thirdQuartile' | 'complete') {
      if (!active) return;
      events.push(`quartile:${q}`);
      client?.recordQuartile(q);
    },
    finish() {
      if (!active) return;
      active = false;
      events.push('session:finish');
      client?.finishSession();
    },
    getEvents: () => Object.freeze([...events]),
  });
}

/** Structural contract for an injected TrueX interactive ad engagement client. */
export interface TruexClientLike {
  requestInteractiveAd(config: { vastConfigUrl: string; userId?: string }): Promise<{ optedIn: boolean; earnedCredit: boolean }>;
}

/** Adapter presenting TrueX interactive opt-in offers to bypass linear pods. */
export interface TruexAdAdapter {
  readonly available: boolean;
  offerInteractiveOptIn(vastConfigUrl: string, userId?: string): Promise<{ optedIn: boolean; skipLinearPod: boolean }>;
}

/** Dependency-injected TrueX interactive opt-in ad engagement adapter. */
export function createTruexAdAdapter(options: { client?: TruexClientLike | null } = {}): TruexAdAdapter {
  const { client = null } = options;
  return Object.freeze({
    available: Boolean(client),
    async offerInteractiveOptIn(vastConfigUrl: string, userId?: string) {
      if (!client || !vastConfigUrl.trim()) return { optedIn: false, skipLinearPod: false };
      const res = await client.requestInteractiveAd({ vastConfigUrl, userId });
      return { optedIn: Boolean(res.optedIn), skipLinearPod: Boolean(res.optedIn && res.earnedCredit) };
    },
  });
}
