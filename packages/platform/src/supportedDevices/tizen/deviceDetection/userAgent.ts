import { DeviceUserAgent } from '../../../enums.ts';

function getNormalizedUserAgent(userAgent?: string): string {
  return String(
    userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''),
  ).toLowerCase();
}

export const getIsTizenUserAgent = (userAgent?: string): boolean =>
  getNormalizedUserAgent(userAgent).includes(DeviceUserAgent.TIZEN_BASE);

export const getIsTizen3UserAgent = (userAgent?: string): boolean =>
  getNormalizedUserAgent(userAgent).includes(DeviceUserAgent.TIZEN_3);

export const getIsTizen4UserAgent = (userAgent?: string): boolean =>
  getNormalizedUserAgent(userAgent).includes(DeviceUserAgent.TIZEN_4_DOT_0);
