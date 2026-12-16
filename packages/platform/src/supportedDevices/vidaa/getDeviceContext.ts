import { LOW_SPEC_VIDEO_CAPABILITY_PROFILE } from '../../constants/device.ts';
import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  WebAPIEnum,
} from '../../enums.ts';
import { initialDeviceInfoState } from '../../state/initialState.ts';
import type { DeviceContext, DeviceContextOptions } from '../../types.ts';
import { getScreenSize } from '../default/getScreenSize.ts';

export function getDeviceContext(options: DeviceContextOptions = {}): DeviceContext {
  const screenSize = getScreenSize(options.runtimeGlobal);
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.VIDAA,
    deployedInstance: DeployedDevice.VIDAA,
    label: 'Smart TV (VIDAA)',
    manufacturer: 'Hisense',
    type: DeployedDevice.VIDAA,
    clientClass: CLIENT_CLASSES.SMART_TV,
    currentWebAPI: WebAPIEnum.VIDAA,
    inputModalities: ['spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    isAnOldDevice: true,
    safeAreaInsetPx: 32,
    backKeyCodes: [27, 8, 461],
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    DRMs: [DRM.WIDEVINE],
    videoCapabilityProfile: LOW_SPEC_VIDEO_CAPABILITY_PROFILE,
    playbackProfile: LOW_SPEC_VIDEO_CAPABILITY_PROFILE,
  };
}
