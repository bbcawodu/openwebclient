import {
  DEFAULT_DEVICE_TYPE,
  DEFAULT_VIDEO_CAPABILITY_PROFILE,
  NOT_SET_CONSTANT,
} from '../constants/device.ts';
import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  FetchDeviceInfoStatus,
  WebAPIEnum,
} from '../enums.ts';
import type { DeviceInfoSlice, ExitAppResult } from '../types.ts';

function defaultExitAppCallback(): ExitAppResult {
  return {
    exited: false,
    reason: 'No native exit hook registered for this host.',
  };
}

function defaultKeepScreenAwakeCallback(): () => void {
  return () => undefined;
}

function defaultIsOnlineCallback(): boolean {
  return typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
}

/**
 * Canonical safe-default baseline for DeviceContext (RFC-001 §6.1).
 * Every platform adapter spreads `...initialDeviceInfoState.deviceContext` first
 * and overrides only diverging properties, guaranteeing zero undefined callbacks.
 */
export const initialDeviceInfoState: DeviceInfoSlice = Object.freeze({
  deviceContext: Object.freeze({
    id: NOT_SET_CONSTANT,
    targetId: DeployedDevice.DESKTOP_WEB,
    deployedInstance: DeployedDevice.DESKTOP_WEB,
    label: 'Desktop Browser',
    manufacturer: NOT_SET_CONSTANT,
    model: NOT_SET_CONSTANT,
    type: DEFAULT_DEVICE_TYPE,
    version: NOT_SET_CONSTANT,
    clientClass: CLIENT_CLASSES.BROWSER,
    currentWebAPI: WebAPIEnum.BROWSER,
    packagedRuntime: false,
    inputModalities: ['pointer', 'keyboard', 'gamepad'],
    supportsPointer: true,
    supportsTouch: false,
    supportsGamepad: true,
    requiresVirtualKeyboard: false,
    isNativeKeyboardPresent: true,
    isTTSEnabled: false,
    isAnOldDevice: false,
    safeAreaInsetPx: 0,
    screenWidth: 1920,
    screenHeight: 1080,
    DRMs: [DRM.WIDEVINE, DRM.FAIRPLAY, DRM.PLAYREADY],
    widevineCert: null,
    videoCapabilityProfile: DEFAULT_VIDEO_CAPABILITY_PROFILE,
    playbackProfile: DEFAULT_VIDEO_CAPABILITY_PROFILE,
    exitAppCallback: defaultExitAppCallback,
    onLoggedInCallback: () => {},
    onLoggedOutCallback: () => {},
    keepScreenAwakeCallback: defaultKeepScreenAwakeCallback,
    speakUsingTTS: () => {},
    loadDeviceScripts: async () => {},
    lifecycle: Object.freeze({
      exitApp: defaultExitAppCallback,
      keepScreenAwake: defaultKeepScreenAwakeCallback,
      isOnline: defaultIsOnlineCallback,
    }),
  }),
  fetchDeviceInfoStatus: FetchDeviceInfoStatus.IDLE,
});
