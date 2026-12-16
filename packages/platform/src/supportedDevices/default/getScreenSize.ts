import type { RuntimeGlobalLike } from '../../types.ts';

export function getScreenSize(
  runtimeGlobal: RuntimeGlobalLike | null | undefined =
    typeof window !== 'undefined' ? (window as unknown as RuntimeGlobalLike) : null,
): { width: number; height: number } {
  return {
    width: runtimeGlobal?.innerWidth || runtimeGlobal?.screen?.width || 1920,
    height: runtimeGlobal?.innerHeight || runtimeGlobal?.screen?.height || 1080,
  };
}
