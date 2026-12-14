import {
  AppErrorCodes,
  BusinessRestrictionErrorCodes,
  ERROR_CATEGORIES,
  ErrorCategories,
  ErrorCodesService,
  ErrorPrefixes,
  ROUTE_CATEGORIES,
} from './constants.js';
import {
  ClientError,
  createBusinessRestrictionError,
  getRouteErrorPrefix,
  isBusinessRestrictionCode,
} from './helpers.js';

export {
  AppErrorCodes,
  BusinessRestrictionErrorCodes,
  ClientError,
  ERROR_CATEGORIES,
  ErrorCategories,
  ErrorCodesService,
  ErrorPrefixes,
  ROUTE_CATEGORIES,
  createBusinessRestrictionError,
  getRouteErrorPrefix,
  isBusinessRestrictionCode,
};

/**
 * Five-tier cross-client error normalizer & event emitter (RFC-001 §8.3).
 * Explicitly separates business policy restrictions (`BEX-*`) from technical faults.
 */
export function createErrorManager({
  eventBus = null,
  store = null,
  getCurrentRoute = null,
} = {}) {
  function classify(error, fallbackCategory = ERROR_CATEGORIES.UNKNOWN) {
    if (!error) return null;
    const code = error.code || 'ERR_UNKNOWN';
    const message = error.message || String(error);
    let category = error.category || fallbackCategory;
    const isBusinessRestriction =
      Boolean(error.isBusinessRestriction) || isBusinessRestrictionCode(code);

    if (category === ERROR_CATEGORIES.UNKNOWN) {
      if (isBusinessRestriction) {
        category =
          code === BusinessRestrictionErrorCodes.MATURE_CONTENT
            ? ERROR_CATEGORIES.MATURITY
            : code === BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED
              ? ERROR_CATEGORIES.CONCURRENCY
              : ERROR_CATEGORIES.AUTH;
      } else if (/401|403|token|session|auth/i.test(`${code} ${message}`)) {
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

    const activeRoute =
      error.routePath || (typeof getCurrentRoute === 'function' ? getCurrentRoute() : '');
    const routePrefix = error.routePrefix || getRouteErrorPrefix(activeRoute);
    const serviceCode = error.serviceCode || ErrorCodesService.GENERIC_ERROR;
    const appErrorCode = error.appErrorCode ?? null;
    const supportCode = `${routePrefix}-${serviceCode}-${appErrorCode ?? code}`;

    return Object.freeze({
      code,
      category,
      serviceCode,
      appErrorCode,
      routePrefix,
      supportCode,
      isBusinessRestriction,
      shouldAlertTechnicalOps: !isBusinessRestriction,
      message,
      recoverable: error.recoverable !== false && category !== ERROR_CATEGORIES.AUTH,
      retryable:
        !isBusinessRestriction &&
        (category === ERROR_CATEGORIES.NETWORK ||
          category === ERROR_CATEGORIES.PLAYBACK),
      timestamp: Date.now(),
    });
  }

  function report(error, fallbackCategory) {
    const normalized = classify(error, fallbackCategory);
    if (!normalized) return null;
    if (store) store.dispatch('ERROR/SET', normalized);
    if (eventBus) {
      eventBus.emit(
        normalized.isBusinessRestriction
          ? 'error:business-restriction'
          : 'error:reported',
        normalized,
      );
      if (normalized.isBusinessRestriction) {
        eventBus.emit('error:reported', normalized);
      }
    }
    return normalized;
  }

  function clear() {
    if (store) store.dispatch('ERROR/SET', null);
    if (eventBus) eventBus.emit('error:cleared', {});
  }

  return Object.freeze({ classify, report, clear });
}
