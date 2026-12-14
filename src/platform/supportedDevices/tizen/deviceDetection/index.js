import { DeployedDeviceKey } from '../../../enums.js';
import { getIsTizenAPIPresent, getIsTizenWebAPIPresent } from './deviceAPI.js';
import { getIsTizenUserAgent } from './userAgent.js';

export const getIsTizenDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
  runtimeGlobal,
} = {}) =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.TIZEN ||
      getIsTizenAPIPresent(runtimeGlobal) ||
      getIsTizenWebAPIPresent(runtimeGlobal) ||
      getIsTizenUserAgent(userAgent),
  );
