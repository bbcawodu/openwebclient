import { DeviceUserAgent } from '../../../enums.ts';

export const getIsWebOSUserAgent = (userAgent?: string): boolean => {
  const ua = String(
    userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''),
  ).toLowerCase();
  return (
    ua.includes(DeviceUserAgent.WEBOS_BASE) ||
    ua.includes(DeviceUserAgent.WEB0S_ALT)
  );
};
