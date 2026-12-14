import { DeviceUserAgent } from '../../../enums.js';

export const getIsVidaaUserAgent = (userAgent) => {
  const ua = String(
    userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''),
  ).toLowerCase();
  return (
    ua.includes(DeviceUserAgent.VIDAA_BASE) ||
    ua.includes(DeviceUserAgent.HISENSE_BASE)
  );
};
