export const getIsVidaaAPIPresent = (
  runtimeGlobal = typeof window !== 'undefined' ? window : null,
) => Boolean(runtimeGlobal?.Hisense_GetFirmWareVersion || runtimeGlobal?.VIDAA);
