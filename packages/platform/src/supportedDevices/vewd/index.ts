import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  DeployedDeviceKey,
  DeviceUserAgent,
  WebAPIEnum,
} from '../../enums.ts';
import { LOW_SPEC_VIDEO_CAPABILITY_PROFILE } from '../../constants/device.ts';
import { initialDeviceInfoState } from '../../state/initialState.ts';
import type { DeviceContext, DeviceContextOptions, DeviceDetectionProbe } from '../../types.ts';
import { getScreenSize } from '../default/getScreenSize.ts';

export const getIsVewdDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
}: DeviceDetectionProbe = {}): boolean =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.VEWD ||
      String(userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''))
        .toLowerCase()
        .includes(DeviceUserAgent.VEWD_BASE),
  );

export function getDeviceContext(options: DeviceContextOptions = {}): DeviceContext {
  const screenSize = getScreenSize(options.runtimeGlobal);
  const videoCapabilityProfile = Object.freeze({
    ...LOW_SPEC_VIDEO_CAPABILITY_PROFILE,
    maxBitrateKbps: 5500,
    bufferGoalSec: 12,
    gapJumpToleranceSec: 0.75,
  });
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.VEWD,
    deployedInstance: DeployedDevice.VEWD,
    label: 'Smart TV (Vewd OS)',
    manufacturer: 'Vewd',
    type: DeployedDevice.VEWD,
    clientClass: CLIENT_CLASSES.SMART_TV,
    currentWebAPI: WebAPIEnum.VEWD,
    isAnOldDevice: true,
    inputModalities: ['spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    safeAreaInsetPx: 36,
    backKeyCodes: [27, 8, 461],
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
    videoCapabilityProfile,
    playbackProfile: videoCapabilityProfile,
  };
}
