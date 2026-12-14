import { isPackagedAppRuntime } from '@build-once-spa/runtime-base-path';

import { CLIENT_CLASSES, PLATFORM_PROFILES } from './profiles.js';

export { CLIENT_CLASSES, PLATFORM_PROFILES };

const UA_MATCHERS = [
  ['tizen', 'tizen'],
  ['web0s', 'webos'],
  ['webos', 'webos'],
  ['vidaa', 'vidaa'],
  ['hisense', 'vidaa'],
  ['vizio', 'vizio'],
  ['titanos', 'titanos'],
  ['playstation', 'playstation'],
  ['ps5', 'playstation'],
  ['ps4', 'playstation'],
  ['xbox', 'xbox'],
];

export function detectTargetPlatform({ userAgent = '', maxTouchPoints = 0 } = {}) {
  const ua = String(
    userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''),
  ).toLowerCase();

  for (const [needle, targetId] of UA_MATCHERS) {
    if (ua.includes(needle)) return targetId;
  }
  if (
    ua.includes('mobi') ||
    ua.includes('android') ||
    ua.includes('iphone') ||
    ua.includes('ipad') ||
    maxTouchPoints > 1
  ) {
    return 'mobile-web';
  }
  return 'desktop-web';
}

/**
 * Dependency-inversion capability contract (`DeviceContext`).
 * Shared components consume capabilities here rather than branching on vendor globals.
 */
export function createDeviceContext({
  targetId,
  overrides = {},
  runtimeGlobal,
  lifecycle = {},
} = {}) {
  const resolvedTarget = targetId || detectTargetPlatform();
  const baseProfile = PLATFORM_PROFILES[resolvedTarget] || PLATFORM_PROFILES['desktop-web'];
  const packagedRuntime = isPackagedAppRuntime({ runtimeGlobal });

  const mergedPlayback = Object.freeze({
    ...baseProfile.playbackProfile,
    ...(overrides.playbackProfile || {}),
  });

  return Object.freeze({
    ...baseProfile,
    ...overrides,
    targetId: resolvedTarget,
    packagedRuntime,
    playbackProfile: mergedPlayback,
    lifecycle: Object.freeze({
      exitApp:
        lifecycle.exitApp ||
        (() => ({ exited: false, reason: 'No native exit hook registered for this host.' })),
      keepScreenAwake: lifecycle.keepScreenAwake || (() => () => undefined),
      isOnline:
        lifecycle.isOnline ||
        (() => (typeof navigator !== 'undefined' ? navigator.onLine !== false : true)),
    }),
  });
}
