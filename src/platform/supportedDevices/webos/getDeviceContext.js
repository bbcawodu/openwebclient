import { SMART_TV_VIDEO_CAPABILITY_PROFILE } from '../../constants/device.js';
import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  WebAPIEnum,
} from '../../enums.js';
import { initialDeviceInfoState } from '../../state/initialState.js';
import { getScreenSize } from '../default/getScreenSize.js';

export function getDeviceContext(options = {}) {
  const screenSize = getScreenSize(options.runtimeGlobal);
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.WEBOS,
    deployedInstance: DeployedDevice.WEBOS,
    label: 'Smart TV (webOS)',
    manufacturer: 'LG',
    type: DeployedDevice.WEBOS,
    clientClass: CLIENT_CLASSES.SMART_TV,
    currentWebAPI: WebAPIEnum.WEBOS,
    inputModalities: ['spatial', 'pointer', 'keyboard'],
    supportsPointer: true,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    safeAreaInsetPx: 32,
    backKeyCodes: [461, 27, 8],
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
    videoCapabilityProfile: SMART_TV_VIDEO_CAPABILITY_PROFILE,
    playbackProfile: SMART_TV_VIDEO_CAPABILITY_PROFILE,
  };
}
