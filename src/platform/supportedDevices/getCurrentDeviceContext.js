import { DeployedDeviceKey } from '../enums.js';
import { DEVICE_CONTEXT_GETTERS } from './contextGetters.js';
import { getIsMobileWebDevice } from './mobileWeb/index.js';
import { getIsPlayStationDevice } from './playstation/index.js';
import { getIsSkyDevice } from './sky/index.js';
import { getIsTitanOSDevice } from './titanos/index.js';
import { getIsTizenDevice } from './tizen/index.js';
import { getIsVidaaDevice } from './vidaa/index.js';
import { getIsVizioDevice } from './vizio/index.js';
import { getIsWebOSDevice } from './webos/index.js';
import { getIsXboxDevice } from './xbox/index.js';

export function resolveDeviceContextKey(probe = {}) {
  if (getIsWebOSDevice(probe)) return DeployedDeviceKey.WEBOS;
  if (getIsTizenDevice(probe)) return DeployedDeviceKey.TIZEN;
  if (getIsVidaaDevice(probe)) return DeployedDeviceKey.VIDAA;
  if (getIsVizioDevice(probe)) return DeployedDeviceKey.VIZIO;
  if (getIsSkyDevice(probe)) return DeployedDeviceKey.SKY;
  if (getIsTitanOSDevice(probe)) return DeployedDeviceKey.TITANOS;
  if (getIsPlayStationDevice(probe)) return DeployedDeviceKey.PLAYSTATION;
  if (getIsXboxDevice(probe)) return DeployedDeviceKey.XBOX;
  if (getIsMobileWebDevice(probe)) return DeployedDeviceKey.MOBILE_WEB;
  return DeployedDeviceKey.DESKTOP_WEB;
}

async function fetchContext(contextKey, options) {
  try {
    const contextGetter =
      DEVICE_CONTEXT_GETTERS[contextKey] ??
      DEVICE_CONTEXT_GETTERS[DeployedDeviceKey.DESKTOP_WEB];
    return await contextGetter(options);
  } catch (error) {
    console.warn(
      `Failed to get device context for key "${contextKey}", falling back to default:`,
      error,
    );
    return DEVICE_CONTEXT_GETTERS[DeployedDeviceKey.DESKTOP_WEB](options);
  }
}

export async function getCurrentDeviceContext({
  deployedDeviceKey = '',
  userAgent = '',
  maxTouchPoints = 0,
  runtimeGlobal,
  loadScripts,
} = {}) {
  const contextKey = resolveDeviceContextKey({
    deployedDeviceKey,
    userAgent,
    maxTouchPoints,
    runtimeGlobal,
  });

  if (typeof loadScripts === 'function') {
    try {
      await loadScripts(contextKey);
    } catch (error) {
      console.warn(
        `Failed to load device scripts for "${contextKey}", continuing safely:`,
        error,
      );
    }
  }

  return fetchContext(contextKey, { userAgent, runtimeGlobal });
}
