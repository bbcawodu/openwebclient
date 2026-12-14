import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  DeployedDeviceKey,
  DeviceUserAgent,
  WebAPIEnum,
} from '../../enums.js';
import { SMART_TV_VIDEO_CAPABILITY_PROFILE } from '../../constants/device.js';
import { initialDeviceInfoState } from '../../state/initialState.js';
import { getScreenSize } from '../default/getScreenSize.js';

export const getIsSkyDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
} = {}) =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.SKY ||
      String(userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''))
        .toLowerCase()
        .includes(DeviceUserAgent.SKY_BASE),
  );

export function getDeviceContext(options = {}) {
  const screenSize = getScreenSize(options.runtimeGlobal);
  const videoCapabilityProfile = Object.freeze({
    ...SMART_TV_VIDEO_CAPABILITY_PROFILE,
    maxBitrateKbps: 6500,
    bufferGoalSec: 14,
    gapJumpToleranceSec: 0.6,
  });
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.SKY,
    deployedInstance: DeployedDevice.SKY,
    label: 'Set-Top / Smart TV (Sky)',
    manufacturer: 'Sky',
    type: DeployedDevice.SKY,
    clientClass: CLIENT_CLASSES.SMART_TV,
    currentWebAPI: WebAPIEnum.SKY,
    inputModalities: ['spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    safeAreaInsetPx: 36,
    backKeyCodes: [27, 8],
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
    videoCapabilityProfile,
    playbackProfile: videoCapabilityProfile,
  };
}
