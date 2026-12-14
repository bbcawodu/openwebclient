import {
  BusinessRestrictionErrorCodes,
  ERROR_CATEGORIES,
  ErrorCodesService,
  ErrorPrefixes,
  ROUTE_CATEGORIES,
} from './constants.js';

const BUSINESS_RESTRICTION_SET = new Set(
  Object.values(BusinessRestrictionErrorCodes),
);

export function isBusinessRestrictionCode(code) {
  return typeof code === 'string' && BUSINESS_RESTRICTION_SET.has(code);
}

export function getRouteErrorPrefix(pathname = '') {
  const normalized = String(pathname || '').trim();
  if (!normalized) {
    return ErrorPrefixes.UNKNOWN;
  }

  for (const [routePrefix, errorPrefix] of Object.entries(ROUTE_CATEGORIES)) {
    if (
      routePrefix !== '/' &&
      (normalized === routePrefix || normalized.startsWith(`${routePrefix}/`))
    ) {
      return errorPrefix;
    }
  }

  return normalized === '/' ? ErrorPrefixes.HOME_SCREEN : ErrorPrefixes.UNKNOWN;
}

export class ClientError extends Error {
  constructor({
    message,
    code = 'ERR_UNKNOWN',
    category = ERROR_CATEGORIES.UNKNOWN,
    serviceCode = ErrorCodesService.GENERIC_ERROR,
    appErrorCode = null,
    routePath = '',
    recoverable = true,
    cause = null,
  } = {}) {
    super(message || 'Unexpected client error');
    this.name = 'ClientError';
    this.code = code;
    this.category = category;
    this.serviceCode = serviceCode;
    this.appErrorCode = appErrorCode;
    this.routePrefix = getRouteErrorPrefix(routePath);
    this.isBusinessRestriction = isBusinessRestrictionCode(code);
    this.recoverable = recoverable;
    this.cause = cause;
  }
}

export function createBusinessRestrictionError({
  code,
  message,
  routePath = '',
  serviceCode = ErrorCodesService.PLAYER_SERVICE,
} = {}) {
  if (!isBusinessRestrictionCode(code)) {
    throw new TypeError(
      `createBusinessRestrictionError: code must be a valid BusinessRestrictionErrorCodes value, received "${code}"`,
    );
  }

  const category =
    code === BusinessRestrictionErrorCodes.MATURE_CONTENT
      ? ERROR_CATEGORIES.MATURITY
      : code === BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED
        ? ERROR_CATEGORIES.CONCURRENCY
        : ERROR_CATEGORIES.AUTH;

  return new ClientError({
    code,
    message: message || `Content restricted (${code})`,
    category,
    serviceCode,
    routePath,
    recoverable: true,
  });
}
