import {
  isPackagedAppRuntime,
  type ResolveBasePathOptions,
} from '@build-once-spa/runtime-base-path';
import { CLIENT_CLASSES, PLATFORM_PROFILES } from './profiles.ts';
import {
  DEVICE_CONTEXT_GETTERS,
  resolveDeviceContextKey,
} from './supportedDevices/index.ts';
import type {
  DeviceContext,
  DeviceDetectionProbe,
  DeviceLifecycleHooks,
  RuntimeGlobalLike,
  VideoCapabilityProfile,
} from './types.ts';

export { CLIENT_CLASSES, PLATFORM_PROFILES };

export function detectTargetPlatform({
  userAgent = '',
  maxTouchPoints = 0,
  runtimeGlobal,
  deployedDeviceKey = '',
}: DeviceDetectionProbe = {}): string {
  return resolveDeviceContextKey({
    deployedDeviceKey,
    userAgent,
    maxTouchPoints,
    runtimeGlobal,
  });
}

/** Dependency-injection options for composing a `DeviceContext` with probe or lifecycle overrides. */
export interface CreateDeviceContextOptions {
  targetId?: string;
  overrides?: Partial<DeviceContext> & {
    videoCapabilityProfile?: Partial<VideoCapabilityProfile>;
    playbackProfile?: Partial<VideoCapabilityProfile>;
  };
  runtimeGlobal?: RuntimeGlobalLike | null;
  lifecycle?: Partial<DeviceLifecycleHooks>;
  userAgent?: string;
  maxTouchPoints?: number;
}

/**
 * Dependency-inversion capability contract (`DeviceContext`).
 * Composes canonical per-platform adapters (`supportedDevices/<platform>`) over
 * `initialDeviceInfoState.deviceContext` safe fallbacks (RFC-001 §6.1).
 */
export function createDeviceContext({
  targetId,
  overrides = {},
  runtimeGlobal,
  lifecycle = {},
  userAgent = '',
  maxTouchPoints = 0,
}: CreateDeviceContextOptions = {}): DeviceContext {
  const resolvedTarget =
    targetId ||
    detectTargetPlatform({ userAgent, maxTouchPoints, runtimeGlobal });
  const getter =
    DEVICE_CONTEXT_GETTERS[resolvedTarget as keyof typeof DEVICE_CONTEXT_GETTERS] ??
    DEVICE_CONTEXT_GETTERS['desktop-web'];
  const baseProfile = getter({ userAgent, runtimeGlobal });
  const packagedRuntime = isPackagedAppRuntime({
    runtimeGlobal: (runtimeGlobal ?? undefined) as ResolveBasePathOptions['runtimeGlobal'],
  });

  const mergedPlayback: VideoCapabilityProfile = Object.freeze({
    ...(baseProfile.videoCapabilityProfile || baseProfile.playbackProfile),
    ...(overrides.videoCapabilityProfile || {}),
    ...(overrides.playbackProfile || {}),
  });

  const resolvedExitApp = lifecycle.exitApp || baseProfile.exitAppCallback;
  const resolvedKeepAwake =
    lifecycle.keepScreenAwake || baseProfile.keepScreenAwakeCallback;
  const resolvedIsOnline =
    lifecycle.isOnline || baseProfile.lifecycle.isOnline;

  return Object.freeze({
    ...baseProfile,
    ...overrides,
    targetId: resolvedTarget,
    deployedInstance: resolvedTarget,
    packagedRuntime,
    videoCapabilityProfile: mergedPlayback,
    playbackProfile: mergedPlayback,
    exitAppCallback: resolvedExitApp,
    keepScreenAwakeCallback: resolvedKeepAwake,
    lifecycle: Object.freeze({
      exitApp: resolvedExitApp,
      keepScreenAwake: resolvedKeepAwake,
      isOnline: resolvedIsOnline,
    }),
  });
}
