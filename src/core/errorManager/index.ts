import type { EventBus, ReactiveStore } from '../types.ts';
import type { ErrorInputLike, NormalizedClientError } from './helpers.ts';
import {
  AppErrorCodes,
  BusinessRestrictionErrorCodes,
  ERROR_CATEGORIES,
  ErrorCategories,
  ErrorCodesService,
  ErrorPrefixes,
  ROUTE_CATEGORIES,
} from './constants.ts';
import {
  ClientError,
  createBusinessRestrictionError,
  getRouteErrorPrefix,
  isBusinessRestrictionCode,
} from './helpers.ts';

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
  type ErrorInputLike,
  type NormalizedClientError,
};

/** Dependency-injection options wiring `createErrorManager` to EventBus, store, and router. */
export interface CreateErrorManagerOptions {
  eventBus?: EventBus | null;
  store?: ReactiveStore | null;
  getCurrentRoute?: (() => string) | null;
}

/** Client error classifier and reporter distinguishing technical faults from policy gates. */
export interface ErrorManager {
  classify(error: unknown, fallbackCategory?: string): NormalizedClientError | null;
  report(error: unknown, fallbackCategory?: string): NormalizedClientError | null;
  clear(): void;
}

/**
 * Five-tier cross-client error normalizer & event emitter (RFC-001 §8.3).
 * Explicitly separates business policy restrictions (`BEX-*`) from technical faults.
 */
export function createErrorManager({
  eventBus = null,
  store = null,
  getCurrentRoute = null,
}: CreateErrorManagerOptions = {}): ErrorManager {
  function classify(
    error: unknown,
    fallbackCategory: string = ERROR_CATEGORIES.UNKNOWN,
  ): NormalizedClientError | null {
    if (!error) return null;
    const errObj: ErrorInputLike = typeof error === 'object' ? (error as ErrorInputLike) : {};
    const code = errObj.code || 'ERR_UNKNOWN';
    const message = errObj.message || String(error);
    let category = errObj.category || fallbackCategory;
    const isBusinessRestriction =
      Boolean(errObj.isBusinessRestriction) || isBusinessRestrictionCode(code);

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
      errObj.routePath || (typeof getCurrentRoute === 'function' ? getCurrentRoute() : '');
    const routePrefix = errObj.routePrefix || getRouteErrorPrefix(activeRoute);
    const serviceCode = errObj.serviceCode || ErrorCodesService.GENERIC_ERROR;
    const appErrorCode = errObj.appErrorCode ?? null;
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
      recoverable: errObj.recoverable !== false && category !== ERROR_CATEGORIES.AUTH,
      retryable:
        !isBusinessRestriction &&
        (category === ERROR_CATEGORIES.NETWORK || category === ERROR_CATEGORIES.PLAYBACK),
      timestamp: Date.now(),
    });
  }

  function report(error: unknown, fallbackCategory?: string): NormalizedClientError | null {
    const normalized = classify(error, fallbackCategory);
    if (!normalized) return null;

    if (store) store.dispatch('ERROR/SET', normalized);
    if (eventBus) {
      eventBus.emit(
        normalized.isBusinessRestriction ? 'error:business-restriction' : 'error:reported',
        normalized,
      );
      if (normalized.isBusinessRestriction) {
        eventBus.emit('error:reported', normalized);
      }
    }

    return normalized;
  }

  function clear(): void {
    if (store) store.dispatch('ERROR/SET', null);
    if (eventBus) eventBus.emit('error:cleared', {});
  }

  return Object.freeze({ classify, report, clear });
}
