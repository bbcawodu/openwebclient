import type { ExitAppResult, RuntimeGlobalLike } from '../../types.ts';

export function createTizenExitAppCallback(
  runtimeGlobal: RuntimeGlobalLike | null | undefined =
    typeof window !== 'undefined' ? (window as unknown as RuntimeGlobalLike) : null,
): () => ExitAppResult {
  return function exitTizenApp(): ExitAppResult {
    try {
      const currentApp = runtimeGlobal?.tizen?.application?.getCurrentApplication?.();
      if (currentApp?.exit) {
        currentApp.exit();
        return { exited: true, reason: 'tizen.application.exit' };
      }
    } catch (error: unknown) {
      console.warn('exitTizenApp failed:', error);
    }
    return { exited: false, reason: 'Tizen runtime API unavailable.' };
  };
}
