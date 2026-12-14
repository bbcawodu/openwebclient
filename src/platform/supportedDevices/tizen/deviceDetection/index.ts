import { DeployedDeviceKey } from '../../../enums.ts';
import type { DeviceDetectionProbe } from '../../../types.ts';
import { getIsTizenAPIPresent, getIsTizenWebAPIPresent } from './deviceAPI.ts';
import { getIsTizenUserAgent } from './userAgent.ts';

export const getIsTizenDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
  runtimeGlobal,
}: DeviceDetectionProbe = {}): boolean =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.TIZEN ||
      getIsTizenAPIPresent(runtimeGlobal) ||
      getIsTizenWebAPIPresent(runtimeGlobal) ||
      getIsTizenUserAgent(userAgent),
  );
