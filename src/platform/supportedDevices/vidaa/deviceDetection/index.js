import { DeployedDeviceKey } from '../../../enums.js';
import { getIsVidaaAPIPresent } from './deviceAPI.js';
import { getIsVidaaUserAgent } from './userAgent.js';

export const getIsVidaaDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
  runtimeGlobal,
} = {}) =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.VIDAA ||
      getIsVidaaAPIPresent(runtimeGlobal) ||
      getIsVidaaUserAgent(userAgent),
  );
