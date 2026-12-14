import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  DeployedDeviceKey,
  DeviceUserAgent,
  WebAPIEnum,
} from '../../enums.ts';
import { SMART_TV_VIDEO_CAPABILITY_PROFILE } from '../../constants/device.ts';
import { initialDeviceInfoState } from '../../state/initialState.ts';
import type { DeviceContext, DeviceContextOptions, DeviceDetectionProbe } from '../../types.ts';
import { getScreenSize } from '../default/getScreenSize.ts';

export const getIsFireboltDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
  runtimeGlobal,
}: DeviceDetectionProbe = {}): boolean =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.FIREBOLT ||
      (runtimeGlobal as Record<string, unknown> | undefined)?.['__firebolt'] ||
      String(userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''))
        .toLowerCase()
        .includes(DeviceUserAgent.FIREBOLT_BASE),
  );

export function getDeviceContext(options: DeviceContextOptions = {}): DeviceContext {
  const screenSize = getScreenSize(options.runtimeGlobal);
  const videoCapabilityProfile = Object.freeze({
    ...SMART_TV_VIDEO_CAPABILITY_PROFILE,
    maxBitrateKbps: 10000,
    bufferGoalSec: 18,
    gapJumpToleranceSec: 0.5,
  });
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.FIREBOLT,
    deployedInstance: DeployedDevice.FIREBOLT,
    label: 'Set-Top / Smart TV (Firebolt / RDK)',
    manufacturer: 'Comcast / RDK',
    type: DeployedDevice.FIREBOLT,
    clientClass: CLIENT_CLASSES.SMART_TV,
    currentWebAPI: WebAPIEnum.FIREBOLT,
    inputModalities: ['spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    safeAreaInsetPx: 40,
    backKeyCodes: [27, 8, 461],
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
    videoCapabilityProfile,
    playbackProfile: videoCapabilityProfile,
  };
}
