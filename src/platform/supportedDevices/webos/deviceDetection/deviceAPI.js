export const getIsWebOSAPIPresent = (
  runtimeGlobal = typeof window !== 'undefined' ? window : null,
) => Boolean(runtimeGlobal?.webOS || runtimeGlobal?.PalmSystem);
