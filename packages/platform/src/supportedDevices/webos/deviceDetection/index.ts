import { DeployedDeviceKey } from '../../../enums.ts';
import type { DeviceDetectionProbe } from '../../../types.ts';
import { getIsWebOSAPIPresent } from './deviceAPI.ts';
import { getIsWebOSUserAgent } from './userAgent.ts';

export const getIsWebOSDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
  runtimeGlobal,
}: DeviceDetectionProbe = {}): boolean =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.WEBOS ||
      getIsWebOSAPIPresent(runtimeGlobal) ||
      getIsWebOSUserAgent(userAgent),
  );
