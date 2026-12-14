import { initialDeviceInfoState } from '../../state/initialState.ts';
import type { DeviceContext, DeviceContextOptions } from '../../types.ts';
import { getScreenSize } from './getScreenSize.ts';
import { loadDeviceScripts } from './loadDeviceScripts.ts';

export function getDeviceContext(options: DeviceContextOptions = {}): DeviceContext {
  const screenSize = getScreenSize(options.runtimeGlobal);
  return {
    ...initialDeviceInfoState.deviceContext,
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    loadDeviceScripts,
  };
}
