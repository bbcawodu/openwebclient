import type { RuntimeGlobalLike } from '../../../types.ts';

export const getIsTizenAPIPresent = (
  runtimeGlobal: RuntimeGlobalLike | null | undefined =
    typeof window !== 'undefined' ? (window as unknown as RuntimeGlobalLike) : null,
): boolean => Boolean(runtimeGlobal?.tizen);

export const getIsTizenWebAPIPresent = (
  runtimeGlobal: RuntimeGlobalLike | null | undefined =
    typeof window !== 'undefined' ? (window as unknown as RuntimeGlobalLike) : null,
): boolean => Boolean(runtimeGlobal?.webapis);
