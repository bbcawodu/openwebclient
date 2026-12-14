export function createTizenExitAppCallback(
  runtimeGlobal = typeof window !== 'undefined' ? window : null,
) {
  return function exitTizenApp() {
    try {
      const currentApp = runtimeGlobal?.tizen?.application?.getCurrentApplication?.();
      if (currentApp?.exit) {
        currentApp.exit();
        return { exited: true, reason: 'tizen.application.exit' };
      }
    } catch (error) {
      console.warn('exitTizenApp failed:', error);
    }
    return { exited: false, reason: 'Tizen runtime API unavailable.' };
  };
}
