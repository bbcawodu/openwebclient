export const ERROR_CATEGORIES = Object.freeze({
  NETWORK: 'network',
  AUTH: 'auth',
  DRM: 'drm',
  PLAYBACK: 'playback',
  CONCURRENCY: 'concurrency',
  MATURITY: 'maturity',
  UNKNOWN: 'unknown',
});

/**
 * Distinguishable cross-client error normalizer & event emitter.
 */
export function createErrorManager({ eventBus = null, store = null } = {}) {
  function classify(error, fallbackCategory = ERROR_CATEGORIES.UNKNOWN) {
    if (!error) return null;
    const code = error.code || 'ERR_UNKNOWN';
    const message = error.message || String(error);
    let category = error.category || fallbackCategory;

    if (category === ERROR_CATEGORIES.UNKNOWN) {
      if (/401|403|token|session|auth/i.test(`${code} ${message}`)) {
        category = ERROR_CATEGORIES.AUTH;
      } else if (/drm|widevine|playready|eme|license/i.test(`${code} ${message}`)) {
        category = ERROR_CATEGORIES.DRM;
      } else if (/concurrent|stream.?limit/i.test(`${code} ${message}`)) {
        category = ERROR_CATEGORIES.CONCURRENCY;
      } else if (/network|fetch|offline|timeout/i.test(`${code} ${message}`)) {
        category = ERROR_CATEGORIES.NETWORK;
      } else if (/mse|decode|media|playback|buffer/i.test(`${code} ${message}`)) {
        category = ERROR_CATEGORIES.PLAYBACK;
      }
    }

    return Object.freeze({
      code,
      category,
      message,
      recoverable: error.recoverable !== false && category !== ERROR_CATEGORIES.AUTH,
      retryable: category === ERROR_CATEGORIES.NETWORK || category === ERROR_CATEGORIES.PLAYBACK,
      timestamp: Date.now(),
    });
  }

  function report(error, fallbackCategory) {
    const normalized = classify(error, fallbackCategory);
    if (store) store.dispatch('ERROR/SET', normalized);
    if (eventBus) eventBus.emit('error:reported', normalized);
    return normalized;
  }

  function clear() {
    if (store) store.dispatch('ERROR/SET', null);
    if (eventBus) eventBus.emit('error:cleared', {});
  }

  return Object.freeze({ classify, report, clear });
}
