/** Broad client form-factor classes used to steer input and layout capability profiles. */
export const CLIENT_CLASSES = Object.freeze({
  BROWSER: 'browser',
  SMART_TV: 'smart-tv',
  CONSOLE: 'console',
} as const);

/** Canonical target identifiers for all 14 supported browser, Smart TV, and console runtimes. */
export const DeployedDevice = Object.freeze({
  DESKTOP_WEB: 'desktop-web',
  MOBILE_WEB: 'mobile-web',
  TIZEN: 'tizen',
  WEBOS: 'webos',
  VIDAA: 'vidaa',
  VIZIO: 'vizio',
  SKY: 'sky',
  TITANOS: 'titanos',
  FIREBOLT: 'firebolt',
  VEWD: 'vewd',
  FETCHTV: 'fetchtv',
  CLARO: 'claro',
  PLAYSTATION: 'playstation',
  XBOX: 'xbox',
} as const);

/** Frozen alias of `DeployedDevice` preserved for target-key lookup parity. */
export const DeployedDeviceKey = Object.freeze({ ...DeployedDevice });

/** Lowercase user-agent substrings quarantined to `platform/` target detection probes. */
export const DeviceUserAgent = Object.freeze({
  TIZEN_BASE: 'tizen',
  TIZEN_4_DOT_0: 'tizen 4.0',
  TIZEN_3: 'tizen 3',
  WEBOS_BASE: 'webos',
  WEB0S_ALT: 'web0s',
  VIDAA_BASE: 'vidaa',
  HISENSE_BASE: 'hisense',
  VIZIO_BASE: 'vizio',
  SKY_BASE: 'sky',
  TITANOS_BASE: 'titanos',
  FIREBOLT_BASE: 'firebolt',
  VEWD_BASE: 'vewd',
  FETCHTV_BASE: 'fetchtv',
  CLARO_BASE: 'claro',
  PLAYSTATION_BASE: 'playstation',
  PS4: 'ps4',
  PS5: 'ps5',
  XBOX_BASE: 'xbox',
  MOBILE: 'mobi',
  ANDROID: 'android',
  IPHONE: 'iphone',
  IPAD: 'ipad',
} as const);

/** Standard EME DRM key-system identifiers supported across browser and living-room targets. */
export const DRM = Object.freeze({
  WIDEVINE: 'com.widevine.alpha',
  PLAYREADY: 'com.microsoft.playready',
  FAIRPLAY: 'com.apple.fps.1_0',
} as const);

/** Runtime OEM Web API namespace identifiers mapped to each deployed device target. */
export const WebAPIEnum = Object.freeze({
  BROWSER: 'browser',
  TIZEN: 'tizen',
  WEBOS: 'webos',
  VIDAA: 'vidaa',
  VIZIO: 'vizio',
  SKY: 'sky',
  TITANOS: 'titanos',
  FIREBOLT: 'firebolt',
  VEWD: 'vewd',
  FETCHTV: 'fetchtv',
  CLARO: 'claro',
  PLAYSTATION: 'playstation',
  XBOX: 'xbox',
} as const);

/** Lifecycle status values for asynchronous device-capability discovery in store slices. */
export const FetchDeviceInfoStatus = Object.freeze({
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
} as const);
