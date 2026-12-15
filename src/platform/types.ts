export type ClientClass = 'browser' | 'smart-tv' | 'console';

export type DeployedDeviceValue =
  | 'desktop-web'
  | 'mobile-web'
  | 'tizen'
  | 'webos'
  | 'vidaa'
  | 'vizio'
  | 'sky'
  | 'titanos'
  | 'firebolt'
  | 'vewd'
  | 'fetchtv'
  | 'claro'
  | 'playstation'
  | 'xbox';

export type DrmKeySystem =
  | 'com.widevine.alpha'
  | 'com.microsoft.playready'
  | 'com.apple.fps.1_0';

export type FetchDeviceInfoStatusValue = 'idle' | 'loading' | 'succeeded' | 'failed';

/** Declarative media bitrate, buffer, memory, ad, and DRM limits for a device runtime. */
export interface VideoCapabilityProfile {
  readonly maxBitrateKbps: number;
  readonly bufferGoalSec: number;
  readonly gapJumpToleranceSec: number;
  readonly lowMemoryMode: boolean;
  readonly reduceVideoMemory: boolean;
  readonly legacyDeviceCompatibility: boolean;
  readonly adVideoFormats: readonly string[];
  readonly adVideoMaxResolution: number;
  readonly adVideoMaxBitrate: number;
  readonly drmSystems: readonly string[];
}

/** Result returned by a platform's `exitApp` lifecycle hook. */
export interface ExitAppResult {
  exited: boolean;
  reason: string;
}

/** Host-provided app exit, wake-lock, and connectivity probes attached to `DeviceContext`. */
export interface DeviceLifecycleHooks {
  readonly exitApp: () => ExitAppResult;
  readonly keepScreenAwake: () => () => void;
  readonly isOnline: () => boolean;
}

/** Platform-localized console controller button glyphs for navigation hints. */
export interface GamepadButtonLabels {
  confirm: string;
  back: string;
  tabPrev: string;
  tabNext: string;
}

/** Structural subset of `window`/`globalThis` inspected by quarantined platform adapters. */
export interface RuntimeGlobalLike {
  innerWidth?: number;
  innerHeight?: number;
  screen?: { width?: number; height?: number };
  location?: {
    protocol?: string;
    pathname?: string;
    search?: string;
    hash?: string;
    href?: string;
    origin?: string;
  };
  tizen?: {
    application?: {
      getCurrentApplication?: () => { exit?: () => void };
    };
  };
  webapis?: unknown;
  webOS?: unknown;
  PalmSystem?: unknown;
  Hisense_GetFirmWareVersion?: unknown;
  VIDAA?: unknown;
  VIZIO?: unknown;
  [key: string]: unknown;
}

/** Probe inputs evaluated to classify the active target platform without global side effects. */
export interface DeviceDetectionProbe {
  deployedDeviceKey?: string;
  userAgent?: string;
  maxTouchPoints?: number;
  runtimeGlobal?: RuntimeGlobalLike | null;
}

/** Inputs accepted by per-target device-context factory getters. */
export interface DeviceContextOptions {
  userAgent?: string;
  runtimeGlobal?: RuntimeGlobalLike | null;
}

/** Immutable capability contract injected across components, input, and media subsystems. */
export interface DeviceContext {
  readonly id: string;
  readonly targetId: string;
  readonly deployedInstance: string;
  readonly label: string;
  readonly manufacturer: string;
  readonly model: string;
  readonly type: string;
  readonly version: string;
  readonly clientClass: ClientClass;
  readonly currentWebAPI: string;
  readonly packagedRuntime: boolean;
  readonly inputModalities: readonly string[];
  readonly supportsPointer: boolean;
  readonly supportsTouch: boolean;
  readonly supportsGamepad: boolean;
  readonly requiresVirtualKeyboard: boolean;
  readonly isNativeKeyboardPresent: boolean;
  readonly isTTSEnabled: boolean;
  readonly isAnOldDevice: boolean;
  readonly safeAreaInsetPx: number;
  readonly screenWidth: number;
  readonly screenHeight: number;
  readonly backKeyCodes?: readonly number[];
  readonly gamepadButtonLabels?: GamepadButtonLabels;
  readonly DRMs: readonly string[];
  readonly widevineCert: string | null;
  readonly videoCapabilityProfile: VideoCapabilityProfile;
  readonly playbackProfile: VideoCapabilityProfile;
  readonly exitAppCallback: () => ExitAppResult;
  readonly onLoggedInCallback: () => void;
  readonly onLoggedOutCallback: () => void;
  readonly keepScreenAwakeCallback: () => () => void;
  readonly speakUsingTTS: (text?: string) => void;
  readonly loadDeviceScripts: () => Promise<void>;
  readonly lifecycle: DeviceLifecycleHooks;
}

/** Store slice holding the resolved `DeviceContext` and async fetch status. */
export interface DeviceInfoSlice {
  readonly deviceContext: DeviceContext;
  readonly fetchDeviceInfoStatus: FetchDeviceInfoStatusValue;
}
