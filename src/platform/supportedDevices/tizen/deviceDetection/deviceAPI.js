export const getIsTizenAPIPresent = (
  runtimeGlobal = typeof window !== 'undefined' ? window : null,
) => Boolean(runtimeGlobal?.tizen);

export const getIsTizenWebAPIPresent = (
  runtimeGlobal = typeof window !== 'undefined' ? window : null,
) => Boolean(runtimeGlobal?.webapis);
