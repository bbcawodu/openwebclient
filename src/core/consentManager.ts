import type { EventBus } from './types.ts';

export type ConsentCategory = 'necessary' | 'analytics' | 'advertising' | 'personalization';

/** Immutable GDPR/CCPA consent flags and IAB TCF string snapshot. */
export interface ConsentSnapshot {
  readonly gdprApplies: boolean;
  readonly ccpaDoNotSell: boolean;
  readonly tcString: string;
  readonly categories: Readonly<Record<ConsentCategory, boolean>>;
}

/** Structural subset of the IAB TCF v2.2 `__tcfapi` global callback function. */
export interface TcfApiLike {
  (
    command: 'getTCData',
    version: number,
    callback: (tcData: {
      tcString?: string;
      gdprApplies?: boolean;
      purpose?: { consents?: Record<string, boolean> };
    }, success: boolean) => void,
  ): void;
}

/** Minimal OneTrust global surface exposing active consent group IDs. */
export interface OneTrustLike {
  OptanonActiveGroups?: string;
}

/** Runtime privacy consent controller gating telemetry, personalization, and ads. */
export interface ConsentManager {
  getSnapshot(): ConsentSnapshot;
  canTrack(category: ConsentCategory): boolean;
  setCategoryConsent(category: ConsentCategory, granted: boolean): ConsentSnapshot;
  setCcpaDoNotSell(doNotSell: boolean): ConsentSnapshot;
  syncFromCmp(): Promise<ConsentSnapshot>;
}

/**
 * GDPR IAB TCF v2.2 & CCPA / OneTrust CMP consent manager.
 * Gates telemetry, personalization, and targeted advertising cleanly via DI.
 */
export function createConsentManager(options: {
  eventBus?: EventBus | null;
  tcfApi?: TcfApiLike | null;
  oneTrust?: OneTrustLike | null;
  initial?: Partial<ConsentSnapshot>;
} = {}): ConsentManager {
  const { eventBus = null, tcfApi = null, oneTrust = null, initial = {} } = options;

  let gdprApplies = Boolean(initial.gdprApplies ?? false);
  let ccpaDoNotSell = Boolean(initial.ccpaDoNotSell ?? false);
  let tcString = String(initial.tcString ?? '');
  const categories: Record<ConsentCategory, boolean> = {
    necessary: true,
    analytics: initial.categories?.analytics ?? !gdprApplies,
    advertising: initial.categories?.advertising ?? (!gdprApplies && !ccpaDoNotSell),
    personalization: initial.categories?.personalization ?? !gdprApplies,
  };

  function snapshot(): ConsentSnapshot {
    return Object.freeze({
      gdprApplies,
      ccpaDoNotSell,
      tcString,
      categories: Object.freeze({ ...categories }),
    });
  }

  function emitUpdate(): ConsentSnapshot {
    const snap = snapshot();
    eventBus?.emit('consent:updated', snap);
    return snap;
  }

  function canTrack(category: ConsentCategory): boolean {
    if (category === 'necessary') return true;
    if (category === 'advertising' && ccpaDoNotSell) return false;
    return Boolean(categories[category]);
  }

  function setCategoryConsent(category: ConsentCategory, granted: boolean): ConsentSnapshot {
    categories[category] = category === 'necessary' ? true : Boolean(granted);
    return emitUpdate();
  }

  function setCcpaDoNotSell(doNotSell: boolean): ConsentSnapshot {
    ccpaDoNotSell = Boolean(doNotSell);
    if (ccpaDoNotSell) categories.advertising = false;
    return emitUpdate();
  }

  async function syncFromCmp(): Promise<ConsentSnapshot> {
    if (oneTrust?.OptanonActiveGroups) {
      const groups = oneTrust.OptanonActiveGroups.split(',').map((g) => g.trim());
      categories.analytics = groups.includes('C0002');
      categories.personalization = groups.includes('C0003');
      categories.advertising = groups.includes('C0004') && !ccpaDoNotSell;
    }
    if (tcfApi) {
      await new Promise<void>((resolve) => {
        tcfApi('getTCData', 2, (tcData, success) => {
          if (success && tcData) {
            gdprApplies = Boolean(tcData.gdprApplies);
            tcString = String(tcData.tcString || '');
            const p = tcData.purpose?.consents || {};
            if (gdprApplies) {
              categories.analytics = Boolean(p['7'] || p['8']);
              categories.personalization = Boolean(p['5'] || p['6']);
              categories.advertising = Boolean(p['3'] || p['4']) && !ccpaDoNotSell;
            }
          }
          resolve();
        });
      });
    }
    return emitUpdate();
  }

  return Object.freeze({
    getSnapshot: snapshot,
    canTrack,
    setCategoryConsent,
    setCcpaDoNotSell,
    syncFromCmp,
  });
}
