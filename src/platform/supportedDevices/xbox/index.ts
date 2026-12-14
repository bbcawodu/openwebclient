import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  DeployedDeviceKey,
  DeviceUserAgent,
  WebAPIEnum,
} from '../../enums.ts';
import { CONSOLE_VIDEO_CAPABILITY_PROFILE } from '../../constants/device.ts';
import { initialDeviceInfoState } from '../../state/initialState.ts';
import type { DeviceContext, DeviceContextOptions, DeviceDetectionProbe } from '../../types.ts';
import { getScreenSize } from '../default/getScreenSize.ts';

export const getIsXboxDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
}: DeviceDetectionProbe = {}): boolean =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.XBOX ||
      String(userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''))
        .toLowerCase()
        .includes(DeviceUserAgent.XBOX_BASE),
  );

export function getDeviceContext(options: DeviceContextOptions = {}): DeviceContext {
  const screenSize = getScreenSize(options.runtimeGlobal);
  const videoCapabilityProfile = Object.freeze({
    ...CONSOLE_VIDEO_CAPABILITY_PROFILE,
    drmSystems: [DRM.PLAYREADY, DRM.WIDEVINE],
  });
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.XBOX,
    deployedInstance: DeployedDevice.XBOX,
    label: 'Game Console (Xbox)',
    manufacturer: 'Microsoft',
    type: DeployedDevice.XBOX,
    clientClass: CLIENT_CLASSES.CONSOLE,
    currentWebAPI: WebAPIEnum.XBOX,
    inputModalities: ['gamepad', 'spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: true,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    safeAreaInsetPx: 40,
    gamepadButtonLabels: {
      confirm: 'A',
      back: 'B',
      tabPrev: 'LB',
      tabNext: 'RB',
    },
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    DRMs: [DRM.PLAYREADY, DRM.WIDEVINE],
    videoCapabilityProfile,
    playbackProfile: videoCapabilityProfile,
  };
}
