export function getScreenSize(runtimeGlobal = typeof window !== 'undefined' ? window : null) {
  return {
    width: runtimeGlobal?.innerWidth || runtimeGlobal?.screen?.width || 1920,
    height: runtimeGlobal?.innerHeight || runtimeGlobal?.screen?.height || 1080,
  };
}
