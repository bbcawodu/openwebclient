import {
  LOW_SPEC_VIDEO_CAPABILITY_PROFILE,
  SMART_TV_VIDEO_CAPABILITY_PROFILE,
} from '../../constants/device.ts';
import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  WebAPIEnum,
} from '../../enums.ts';
import { initialDeviceInfoState } from '../../state/initialState.ts';
import type { DeviceContext, DeviceContextOptions } from '../../types.ts';
import { getScreenSize } from '../default/getScreenSize.ts';
import {
  getIsTizen3UserAgent,
  getIsTizen4UserAgent,
} from './deviceDetection/userAgent.ts';
import { createTizenExitAppCallback } from './exitAppCallback.ts';

export function getDeviceContext(options: DeviceContextOptions = {}): DeviceContext {
  const isLegacyModel =
    getIsTizen3UserAgent(options.userAgent) ||
    getIsTizen4UserAgent(options.userAgent);
  const videoCapabilityProfile = isLegacyModel
    ? LOW_SPEC_VIDEO_CAPABILITY_PROFILE
    : SMART_TV_VIDEO_CAPABILITY_PROFILE;
  const screenSize = getScreenSize(options.runtimeGlobal);
  const exitAppCallback = createTizenExitAppCallback(options.runtimeGlobal);

  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.TIZEN,
    deployedInstance: DeployedDevice.TIZEN,
    label: 'Smart TV (Tizen)',
    manufacturer: 'Samsung',
    type: DeployedDevice.TIZEN,
    clientClass: CLIENT_CLASSES.SMART_TV,
    currentWebAPI: WebAPIEnum.TIZEN,
    inputModalities: ['spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    isAnOldDevice: isLegacyModel,
    safeAreaInsetPx: 32,
    backKeyCodes: [10009, 27, 8],
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
    widevineCert: null,
    videoCapabilityProfile,
    playbackProfile: videoCapabilityProfile,
    exitAppCallback,
  };
}
