import { CLIENT_CLASSES, DeployedDeviceKey } from './enums.ts';
import { DEVICE_CONTEXT_GETTERS } from './supportedDevices/contextGetters.ts';
import type { DeviceContext } from './types.ts';

export { CLIENT_CLASSES };

/**
 * Declarative hardware, input, overscan, and playback capability profiles
 * synthesized from canonical per-platform `supportedDevices/<platform>/` modules.
 */
export const PLATFORM_PROFILES: Readonly<Record<string, DeviceContext>> = Object.freeze(
  Object.fromEntries(
    Object.values(DeployedDeviceKey).map((key) => [
      key,
      Object.freeze(DEVICE_CONTEXT_GETTERS[key]()),
    ]),
  ),
);
