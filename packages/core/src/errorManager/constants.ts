/** Lowercase canonical error taxonomy used for classification, retries, and alert routing. */
export const ERROR_CATEGORIES = Object.freeze({
  NETWORK: 'network',
  AUTH: 'auth',
  DRM: 'drm',
  PLAYBACK: 'playback',
  CONCURRENCY: 'concurrency',
  MATURITY: 'maturity',
  ADS: 'ads',
  API: 'api',
  DEEPLINK: 'deeplink',
  APPLICATION_CRASH: 'application_crash',
  UNKNOWN: 'unknown',
} as const);

export type ErrorCategoryValue = (typeof ERROR_CATEGORIES)[keyof typeof ERROR_CATEGORIES];

/** Uppercase diagnostic category labels emitted in support and crash reports. */
export const ErrorCategories = Object.freeze({
  API: 'API',
  APPLICATION_CRASH: 'APPLICATION_CRASH',
  ERROR_SCREEN: 'ERROR_SCREEN',
  NETWORK: 'NETWORK',
  ADS: 'ADS',
  VIDEO_PLAYER: 'VIDEO_PLAYER',
  VOICE_SEARCH_MANAGER: 'VOICE_SEARCH_MANAGER',
  DEEPLINK: 'DEEPLINK',
} as const);

/** Two- and three-letter service origin codes embedded in customer support codes. */
export const ErrorCodesService = Object.freeze({
  ACCOUNT_SERVICE: 'AS',
  BROWSE_SERVICE: 'BS',
  CONTENT_DETAILS_SERVICE: 'CDS',
  HOME_SERVICE: 'HS',
  NETWORK_DETECTOR_SERVICE: 'NDS',
  SEARCH_SERVICE: 'SS',
  SESSION_EXPIRED_SERVICE: 'SES',
  SETTINGS_SERVICE: 'SGS',
  WATCH_HISTORY_SERVICE: 'WHS',
  WATCHLIST_SERVICE: 'WLS',
  PLAYER_SERVICE: 'PS',
  GENERIC_ERROR: 'GE',
} as const);

export type ErrorServiceCode = (typeof ErrorCodesService)[keyof typeof ErrorCodesService];

/** Numeric application-domain fault identifiers mapped to playback and catalog failures. */
export const AppErrorCodes = Object.freeze({
  NOT_FOUND_EPISODE_ERROR: 1,
  NOT_FOUND_SERIES_ERROR: 2,
  NOT_FOUND_MOVIE_ERROR: 3,
  LOAD_ERROR: 6,
  NOT_AVAILABLE_ERROR: 7,
  PLAY_STREAM_ERROR: 8,
  PLAY_SESSION_KEEP_ALIVE_ERROR: 9,
  PLAY_CONCURRENT_STREAM_LIMIT_REACHED: 10,
  CONTENT_OBJECT_MISSING: 12,
  STREAM_LINKS_MISSING: 13,
  CONTENT_ID_MISSING: 16,
  COMING_SOON: 17,
  ADS_BLOCKED_OR_FAILED: 18,
} as const);

export type AppErrorCode = (typeof AppErrorCodes)[keyof typeof AppErrorCodes];

/** Business policy restriction codes (`BEX-*`) separated from technical operational faults. */
export const BusinessRestrictionErrorCodes = Object.freeze({
  MATURE_CONTENT: 'BEX-MATURED-CONTENT',
  PREMIUM_REQUIRED: 'BEX-PREMIUM-REQUIRED',
  PREMIUM_DUB_REQUIRED: 'BEX-PREMIUM-DUB-REQUIRED',
  GEO_LOCATION: 'BEX-GEO-LOCATION',
  COMING_SOON_CONTENT: 'BEX-COMING-SOON-CONTENT',
  UNAVAILABLE_CONTENT: 'BEX-UNAVAILABLE-CONTENT',
  STREAM_LIMIT_REACHED: 'BEX-STREAM-LIMIT-REACHED',
  OFFLINE_UNAVAILABLE: 'BEX-OFFLINE-UNAVAILABLE',
} as const);

export type BusinessRestrictionCode =
  (typeof BusinessRestrictionErrorCodes)[keyof typeof BusinessRestrictionErrorCodes];

/** Two-letter route prefixes identifying the active screen in generated support codes. */
export const ErrorPrefixes = Object.freeze({
  PLAYER: 'PL',
  HOME_SCREEN: 'HS',
  CONTENT_DETAILS: 'CD',
  WATCHLIST: 'WL',
  HISTORY: 'HT',
  SETTINGS: 'SG',
  BROWSE: 'BW',
  SEARCH: 'SC',
  ACCOUNT: 'AC',
  PROFILE_SELECTOR: 'PS',
  SESSION_EXPIRED: 'SE',
  DEEPLINK: 'DL',
  UNKNOWN: 'UN',
} as const);

export type ErrorPrefix = (typeof ErrorPrefixes)[keyof typeof ErrorPrefixes];

/** Route-path-to-error-prefix lookup table consulted when formatting support codes. */
export const ROUTE_CATEGORIES: Readonly<Record<string, ErrorPrefix>> = Object.freeze({
  '/': ErrorPrefixes.HOME_SCREEN,
  '/home': ErrorPrefixes.HOME_SCREEN,
  '/detail': ErrorPrefixes.CONTENT_DETAILS,
  '/items': ErrorPrefixes.CONTENT_DETAILS,
  '/watch': ErrorPrefixes.PLAYER,
  '/video': ErrorPrefixes.PLAYER,
  '/browse': ErrorPrefixes.BROWSE,
  '/search': ErrorPrefixes.SEARCH,
  '/watchlist': ErrorPrefixes.WATCHLIST,
  '/history': ErrorPrefixes.HISTORY,
  '/settings': ErrorPrefixes.SETTINGS,
  '/account': ErrorPrefixes.ACCOUNT,
  '/profiles': ErrorPrefixes.PROFILE_SELECTOR,
  '/session-expired': ErrorPrefixes.SESSION_EXPIRED,
});
