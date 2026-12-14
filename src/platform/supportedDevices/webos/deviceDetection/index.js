import { DeployedDeviceKey } from '../../../enums.js';
import { getIsWebOSAPIPresent } from './deviceAPI.js';
import { getIsWebOSUserAgent } from './userAgent.js';

export const getIsWebOSDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
  runtimeGlobal,
} = {}) =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.WEBOS ||
      getIsWebOSAPIPresent(runtimeGlobal) ||
      getIsWebOSUserAgent(userAgent),
  );
