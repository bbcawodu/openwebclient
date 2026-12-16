import {
  BusinessRestrictionErrorCodes,
  ERROR_CATEGORIES,
  ErrorCodesService,
  ErrorPrefixes,
  ROUTE_CATEGORIES,
  type BusinessRestrictionCode,
  type ErrorPrefix,
} from './constants.ts';

const BUSINESS_RESTRICTION_SET = new Set<string>(
  Object.values(BusinessRestrictionErrorCodes),
);

export function isBusinessRestrictionCode(code: unknown): code is BusinessRestrictionCode {
  return typeof code === 'string' && BUSINESS_RESTRICTION_SET.has(code);
}

export function getRouteErrorPrefix(pathname = ''): ErrorPrefix {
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

/** Loose error-like object shape inspected when classifying arbitrary thrown values. */
export interface ErrorInputLike {
  code?: string;
  message?: string;
  category?: string;
  isBusinessRestriction?: boolean;
  routePath?: string;
  routePrefix?: string;
  serviceCode?: string;
  appErrorCode?: number | null;
  recoverable?: boolean;
}

/** Frozen, support-coded error record emitted on the EventBus and persisted in store state. */
export interface NormalizedClientError {
  readonly code: string;
  readonly category: string;
  readonly serviceCode: string;
  readonly appErrorCode: number | null;
  readonly routePrefix: string;
  readonly supportCode: string;
  readonly isBusinessRestriction: boolean;
  readonly shouldAlertTechnicalOps: boolean;
  readonly message: string;
  readonly recoverable: boolean;
  readonly retryable: boolean;
  readonly timestamp: number;
}

/** Constructor options for instantiating a structured `ClientError`. */
export interface ClientErrorOptions {
  message?: string;
  code?: string;
  category?: string;
  serviceCode?: string;
  appErrorCode?: number | null;
  routePath?: string;
  recoverable?: boolean;
  cause?: unknown;
}

export class ClientError extends Error {
  readonly code: string;
  readonly category: string;
  readonly serviceCode: string;
  readonly appErrorCode: number | null;
  readonly routePrefix: ErrorPrefix;
  readonly isBusinessRestriction: boolean;
  readonly recoverable: boolean;
  override readonly cause: unknown;

  constructor({
    message,
    code = 'ERR_UNKNOWN',
    category = ERROR_CATEGORIES.UNKNOWN,
    serviceCode = ErrorCodesService.GENERIC_ERROR,
    appErrorCode = null,
    routePath = '',
    recoverable = true,
    cause = null,
  }: ClientErrorOptions = {}) {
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

/** Parameters for constructing a validated `BEX-*` business-restriction `ClientError`. */
export interface CreateBusinessRestrictionErrorOptions {
  code?: string;
  message?: string;
  routePath?: string;
  serviceCode?: string;
}

export function createBusinessRestrictionError({
  code,
  message,
  routePath = '',
  serviceCode = ErrorCodesService.PLAYER_SERVICE,
}: CreateBusinessRestrictionErrorOptions = {}): ClientError {
  if (!isBusinessRestrictionCode(code)) {
    throw new TypeError(
      `createBusinessRestrictionError: code must be a valid BusinessRestrictionErrorCodes value, received "${String(code)}"`,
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
