import { DeviceUserAgent } from '../../../enums.js';

function getNormalizedUserAgent(userAgent) {
  return String(
    userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''),
  ).toLowerCase();
}

export const getIsTizenUserAgent = (userAgent) =>
  getNormalizedUserAgent(userAgent).includes(DeviceUserAgent.TIZEN_BASE);

export const getIsTizen3UserAgent = (userAgent) =>
  getNormalizedUserAgent(userAgent).includes(DeviceUserAgent.TIZEN_3);

export const getIsTizen4UserAgent = (userAgent) =>
  getNormalizedUserAgent(userAgent).includes(DeviceUserAgent.TIZEN_4_DOT_0);
