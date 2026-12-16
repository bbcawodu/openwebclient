import type { EventBus } from '@openwebclient/core/types';

/** Single linear ad creative with duration in seconds and optional skip threshold. */
export interface AdCreative {
  id: string;
  durationSec: number;
  skippableAfterSec?: number | null;
}

/** Ordered sequence of ad creatives scheduled within one ad break pod. */
export interface AdPod {
  id: string;
  ads: AdCreative[];
}

/** Timestamped tracking beacon emitted during ad pod playback lifecycle. */
export interface AdBeaconEntry {
  eventType: string;
  adId: string | null;
  podId: string | null;
  timestamp: number;
}

/** Snapshot of active ad pod progress, remaining duration, and skip eligibility. */
export interface AdBreakState {
  active: boolean;
  podId: string | null;
  adIndex: number;
  totalAds: number;
  currentAd: AdCreative | null;
  elapsedSec: number;
  remainingSec: number;
  canSkip: boolean;
  skipCountdownSec: number | null;
}

export function createAdBreakManager({
  eventBus = null,
  beaconSink = null,
}: {
  eventBus?: EventBus | null;
  beaconSink?: ((entry: AdBeaconEntry) => void) | null;
} = {}) {
  let activePod: AdPod | null = null;
  let adIndex = 0;
  let elapsedSec = 0;
  const firedQuartiles = new Set<string>();
  const beacons: AdBeaconEntry[] = [];

  function fireBeacon(eventType: string, ad: AdCreative | null): AdBeaconEntry {
    const entry: AdBeaconEntry = {
      eventType,
      adId: ad?.id ?? null,
      podId: activePod?.id ?? null,
      timestamp: Date.now(),
    };
    beacons.push(entry);
    if (typeof beaconSink === 'function') beaconSink(entry);
    if (eventBus) eventBus.emit(`ads:${eventType}`, entry);
    return entry;
  }

  function currentAd(): AdCreative | null {
    return activePod ? (activePod.ads[adIndex] ?? null) : null;
  }

  function getState(): AdBreakState {
    const ad = currentAd();
    const durationSec = ad?.durationSec || 0;
    const remainingSec = Math.max(0, durationSec - elapsedSec);
    const skipAfter = typeof ad?.skippableAfterSec === 'number' ? ad.skippableAfterSec : null;
    const canSkip = skipAfter !== null && elapsedSec >= skipAfter;

    return {
      active: Boolean(activePod && ad),
      podId: activePod?.id ?? null,
      adIndex,
      totalAds: activePod?.ads?.length ?? 0,
      currentAd: ad,
      elapsedSec,
      remainingSec,
      canSkip,
      skipCountdownSec: skipAfter !== null ? Math.max(0, skipAfter - elapsedSec) : null,
    };
  }

  function startPod(pod: AdPod): AdBreakState {
    if (!pod || !Array.isArray(pod.ads) || pod.ads.length === 0) {
      throw new Error('Ad pod must contain at least one ad.');
    }

    activePod = pod;
    adIndex = 0;
    elapsedSec = 0;
    firedQuartiles.clear();

    const ad = currentAd();
    fireBeacon('impression', ad);
    fireBeacon('start', ad);
    return getState();
  }

  function nextAdOrFinish(): void {
    if (!activePod) return;
    if (adIndex + 1 < activePod.ads.length) {
      adIndex += 1;
      elapsedSec = 0;
      firedQuartiles.clear();
      const next = currentAd();
      fireBeacon('impression', next);
      fireBeacon('start', next);
    } else {
      const finishedPod = activePod;
      activePod = null;
      adIndex = 0;
      elapsedSec = 0;
      if (eventBus) eventBus.emit('ads:pod-complete', { podId: finishedPod.id });
    }
  }

  function advance(deltaSec: number): AdBreakState {
    const ad = currentAd();
    if (!ad) return getState();
    elapsedSec = Math.min(ad.durationSec, elapsedSec + Math.max(0, Number(deltaSec) || 0));
    const ratio = ad.durationSec > 0 ? elapsedSec / ad.durationSec : 1;

    if (ratio >= 0.25 && !firedQuartiles.has('firstQuartile')) { firedQuartiles.add('firstQuartile'); fireBeacon('firstQuartile', ad); }
    if (ratio >= 0.5 && !firedQuartiles.has('midpoint')) { firedQuartiles.add('midpoint'); fireBeacon('midpoint', ad); }
    if (ratio >= 0.75 && !firedQuartiles.has('thirdQuartile')) { firedQuartiles.add('thirdQuartile'); fireBeacon('thirdQuartile', ad); }
    if (elapsedSec >= ad.durationSec) { fireBeacon('complete', ad); nextAdOrFinish(); }
    return getState();
  }

  function skipAd() {
    const st = getState();
    if (!st.active || !st.canSkip) {
      return { skipped: false, reason: 'Ad is not skippable yet.' };
    }
    fireBeacon('skip', st.currentAd);
    nextAdOrFinish();
    return { skipped: true, state: getState() };
  }

  return Object.freeze({
    getState, startPod, advance, skipAd,
    getBeacons: () => beacons.slice(),
  });
}
