import { DeviceUserAgent } from '../../../enums.js';

export const getIsWebOSUserAgent = (userAgent) => {
  const ua = String(
    userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''),
  ).toLowerCase();
  return (
    ua.includes(DeviceUserAgent.WEBOS_BASE) ||
    ua.includes(DeviceUserAgent.WEB0S_ALT)
  );
};
