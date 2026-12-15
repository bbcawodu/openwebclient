import { DeployedDeviceKey } from '../enums.ts';
import type {
  DeployedDeviceValue,
  DeviceContext,
  DeviceContextOptions,
  DeviceDetectionProbe,
} from '../types.ts';
import { DEVICE_CONTEXT_GETTERS } from './contextGetters.ts';
import { getIsClaroDevice } from './claro/index.ts';
import { getIsFetchTvDevice } from './fetchtv/index.ts';
import { getIsFireboltDevice } from './firebolt/index.ts';
import { getIsMobileWebDevice } from './mobileWeb/index.ts';
import { getIsPlayStationDevice } from './playstation/index.ts';
import { getIsSkyDevice } from './sky/index.ts';
import { getIsTitanOSDevice } from './titanos/index.ts';
import { getIsTizenDevice } from './tizen/index.ts';
import { getIsVewdDevice } from './vewd/index.ts';
import { getIsVidaaDevice } from './vidaa/index.ts';
import { getIsVizioDevice } from './vizio/index.ts';
import { getIsWebOSDevice } from './webos/index.ts';
import { getIsXboxDevice } from './xbox/index.ts';

export function resolveDeviceContextKey(probe: DeviceDetectionProbe = {}): DeployedDeviceValue {
  if (getIsWebOSDevice(probe)) return DeployedDeviceKey.WEBOS;
  if (getIsTizenDevice(probe)) return DeployedDeviceKey.TIZEN;
  if (getIsVidaaDevice(probe)) return DeployedDeviceKey.VIDAA;
  if (getIsVizioDevice(probe)) return DeployedDeviceKey.VIZIO;
  if (getIsSkyDevice(probe)) return DeployedDeviceKey.SKY;

  if (getIsTitanOSDevice(probe)) return DeployedDeviceKey.TITANOS;
  if (getIsFireboltDevice(probe)) return DeployedDeviceKey.FIREBOLT;
  if (getIsVewdDevice(probe)) return DeployedDeviceKey.VEWD;
  if (getIsFetchTvDevice(probe)) return DeployedDeviceKey.FETCHTV;
  if (getIsClaroDevice(probe)) return DeployedDeviceKey.CLARO;

  if (getIsPlayStationDevice(probe)) return DeployedDeviceKey.PLAYSTATION;
  if (getIsXboxDevice(probe)) return DeployedDeviceKey.XBOX;

  if (getIsMobileWebDevice(probe)) return DeployedDeviceKey.MOBILE_WEB;
  return DeployedDeviceKey.DESKTOP_WEB;
}

async function fetchContext(
  contextKey: DeployedDeviceValue,
  options: DeviceContextOptions,
): Promise<DeviceContext> {
  try {
    const contextGetter =
      DEVICE_CONTEXT_GETTERS[contextKey] ??
      DEVICE_CONTEXT_GETTERS[DeployedDeviceKey.DESKTOP_WEB];
    return await contextGetter(options);
  } catch (error: unknown) {
    console.warn(
      `Failed to get device context for key "${contextKey}", falling back to default:`,
      error,
    );
    return DEVICE_CONTEXT_GETTERS[DeployedDeviceKey.DESKTOP_WEB](options);
  }
}

/** Probe options plus optional asynchronous OEM script loader for `getCurrentDeviceContext`. */
export interface GetCurrentDeviceContextOptions extends DeviceDetectionProbe {
  loadScripts?: (contextKey: DeployedDeviceValue) => Promise<void> | void;
}

export async function getCurrentDeviceContext({
  deployedDeviceKey = '',
  userAgent = '',
  maxTouchPoints = 0,
  runtimeGlobal,
  loadScripts,
}: GetCurrentDeviceContextOptions = {}): Promise<DeviceContext> {
  const contextKey = resolveDeviceContextKey({
    deployedDeviceKey,
    userAgent,
    maxTouchPoints,
    runtimeGlobal,
  });

  if (typeof loadScripts === 'function') {
    try {
      await loadScripts(contextKey);
    } catch (error: unknown) {
      console.warn(
        `Failed to load device scripts for "${contextKey}", continuing safely:`,
        error,
      );
    }
  }

  return fetchContext(contextKey, { userAgent, runtimeGlobal });
}
