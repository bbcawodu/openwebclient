import { DeviceUserAgent } from '../../../enums.ts';

export const getIsVidaaUserAgent = (userAgent?: string): boolean => {
  const ua = String(
    userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''),
  ).toLowerCase();
  return (
    ua.includes(DeviceUserAgent.VIDAA_BASE) ||
    ua.includes(DeviceUserAgent.HISENSE_BASE)
  );
};
