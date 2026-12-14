import { DeployedDeviceKey } from '../../../enums.ts';
import type { DeviceDetectionProbe } from '../../../types.ts';
import { getIsVidaaAPIPresent } from './deviceAPI.ts';
import { getIsVidaaUserAgent } from './userAgent.ts';

export const getIsVidaaDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
  runtimeGlobal,
}: DeviceDetectionProbe = {}): boolean =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.VIDAA ||
      getIsVidaaAPIPresent(runtimeGlobal) ||
      getIsVidaaUserAgent(userAgent),
  );
