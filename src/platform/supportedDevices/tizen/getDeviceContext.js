import {
  LOW_SPEC_VIDEO_CAPABILITY_PROFILE,
  SMART_TV_VIDEO_CAPABILITY_PROFILE,
} from '../../constants/device.js';
import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  WebAPIEnum,
} from '../../enums.js';
import { initialDeviceInfoState } from '../../state/initialState.js';
import { getScreenSize } from '../default/getScreenSize.js';
import {
  getIsTizen3UserAgent,
  getIsTizen4UserAgent,
} from './deviceDetection/userAgent.js';
import { createTizenExitAppCallback } from './exitAppCallback.js';

export function getDeviceContext(options = {}) {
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
    // Samsung TVs require dynamic Widevine service certificate fetch
    widevineCert: null,
    videoCapabilityProfile,
    playbackProfile: videoCapabilityProfile,
    exitAppCallback,
  };
}
