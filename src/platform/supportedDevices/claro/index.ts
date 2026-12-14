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

export const getIsClaroDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
}: DeviceDetectionProbe = {}): boolean =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.CLARO ||
      String(userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''))
        .toLowerCase()
        .includes(DeviceUserAgent.CLARO_BASE),
  );

export function getDeviceContext(options: DeviceContextOptions = {}): DeviceContext {
  const screenSize = getScreenSize(options.runtimeGlobal);
  const videoCapabilityProfile = Object.freeze({
    ...LOW_SPEC_VIDEO_CAPABILITY_PROFILE,
    maxBitrateKbps: 5500,
    bufferGoalSec: 12,
    gapJumpToleranceSec: 0.7,
  });
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.CLARO,
    deployedInstance: DeployedDevice.CLARO,
    label: 'Operator Set-Top Box (Claro)',
    manufacturer: 'Claro',
    type: DeployedDevice.CLARO,
    clientClass: CLIENT_CLASSES.SMART_TV,
    currentWebAPI: WebAPIEnum.CLARO,
    isAnOldDevice: true,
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
