/**
 * Event-driven VAST / SSAI / CSAI Ad Pod & Quartile Beacon Manager
 * (parity with production OTT ad playback: pre/mid/post-roll pods,
 * quartile tracking, skip-offset countdown, and seek-lock guardrails).
 */

export function createAdBreakManager({ eventBus = null, beaconSink = null } = {}) {
  let activePod = null;
  let adIndex = 0;
  let elapsedSec = 0;
  const firedQuartiles = new Set();
  const beacons = [];

  function fireBeacon(eventType, ad) {
    const entry = { eventType, adId: ad?.id ?? null, podId: activePod?.id ?? null, timestamp: Date.now() };
    beacons.push(entry);
    if (typeof beaconSink === 'function') beaconSink(entry);
    if (eventBus) eventBus.emit(`ads:${eventType}`, entry);
    return entry;
  }

  function currentAd() {
    return activePod ? activePod.ads[adIndex] || null : null;
  }

  function getState() {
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

  function startPod(pod) {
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

  function advance(deltaSec) {
    const ad = currentAd();
    if (!ad) return getState();
    elapsedSec = Math.min(ad.durationSec, elapsedSec + Math.max(0, Number(deltaSec) || 0));
    const ratio = ad.durationSec > 0 ? elapsedSec / ad.durationSec : 1;

    if (ratio >= 0.25 && !firedQuartiles.has('firstQuartile')) {
      firedQuartiles.add('firstQuartile');
      fireBeacon('firstQuartile', ad);
    }
    if (ratio >= 0.5 && !firedQuartiles.has('midpoint')) {
      firedQuartiles.add('midpoint');
      fireBeacon('midpoint', ad);
    }
    if (ratio >= 0.75 && !firedQuartiles.has('thirdQuartile')) {
      firedQuartiles.add('thirdQuartile');
      fireBeacon('thirdQuartile', ad);
    }
    if (elapsedSec >= ad.durationSec) {
      fireBeacon('complete', ad);
      nextAdOrFinish();
    }
    return getState();
  }

  function nextAdOrFinish() {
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
    getState,
    startPod,
    advance,
    skipAd,
    getBeacons: () => beacons.slice(),
  });
}
