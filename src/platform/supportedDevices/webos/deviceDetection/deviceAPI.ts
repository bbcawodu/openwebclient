import type { RuntimeGlobalLike } from '../../../types.ts';

export const getIsWebOSAPIPresent = (
  runtimeGlobal: RuntimeGlobalLike | null | undefined =
    typeof window !== 'undefined' ? (window as unknown as RuntimeGlobalLike) : null,
): boolean => Boolean(runtimeGlobal?.webOS || runtimeGlobal?.PalmSystem);
