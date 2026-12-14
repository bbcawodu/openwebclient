import { initialDeviceInfoState } from '../../state/initialState.js';
import { getScreenSize } from './getScreenSize.js';
import { loadDeviceScripts } from './loadDeviceScripts.js';

export function getDeviceContext(options = {}) {
  const screenSize = getScreenSize(options.runtimeGlobal);
  return {
    ...initialDeviceInfoState.deviceContext,
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    loadDeviceScripts,
  };
}
