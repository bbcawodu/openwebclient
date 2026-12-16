import type { RuntimeGlobalLike } from '../../../types.ts';

export const getIsVidaaAPIPresent = (
  runtimeGlobal: RuntimeGlobalLike | null | undefined =
    typeof window !== 'undefined' ? (window as unknown as RuntimeGlobalLike) : null,
): boolean => Boolean(runtimeGlobal?.Hisense_GetFirmWareVersion || runtimeGlobal?.VIDAA);
