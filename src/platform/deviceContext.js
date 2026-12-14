import { isPackagedAppRuntime } from '@build-once-spa/runtime-base-path';

export const CLIENT_CLASSES = Object.freeze({
  BROWSER: 'browser',
  SMART_TV: 'smart-tv',
  CONSOLE: 'console',
});

export const PLATFORM_PROFILES = Object.freeze({
  'desktop-web': {
    targetId: 'desktop-web',
    label: 'Desktop Browser',
    clientClass: CLIENT_CLASSES.BROWSER,
    inputModalities: ['pointer', 'keyboard', 'gamepad'],
    supportsPointer: true,
    supportsTouch: false,
    supportsGamepad: true,
    requiresVirtualKeyboard: false,
    safeAreaInsetPx: 0,
    playbackProfile: {
      maxBitrateKbps: 16000,
      bufferGoalSec: 30,
      gapJumpToleranceSec: 0.3,
      lowMemoryMode: false,
      drmSystems: ['com.widevine.alpha', 'com.apple.fps.1_0', 'com.microsoft.playready'],
    },
  },
  'mobile-web': {
    targetId: 'mobile-web',
    label: 'Mobile Browser',
    clientClass: CLIENT_CLASSES.BROWSER,
    inputModalities: ['touch', 'pointer', 'keyboard'],
    supportsPointer: true,
    supportsTouch: true,
    supportsGamepad: false,
    requiresVirtualKeyboard: false,
    safeAreaInsetPx: 0,
    playbackProfile: {
      maxBitrateKbps: 8000,
      bufferGoalSec: 20,
      gapJumpToleranceSec: 0.3,
      lowMemoryMode: false,
      drmSystems: ['com.widevine.alpha', 'com.apple.fps.1_0'],
    },
  },
  tizen: {
    targetId: 'tizen',
    label: 'Smart TV (Tizen)',
    clientClass: CLIENT_CLASSES.SMART_TV,
    inputModalities: ['spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    safeAreaInsetPx: 32,
    backKeyCodes: [10009, 27, 8],
    playbackProfile: {
      maxBitrateKbps: 6000,
      bufferGoalSec: 12,
      gapJumpToleranceSec: 0.8,
      lowMemoryMode: true,
      drmSystems: ['com.widevine.alpha', 'com.microsoft.playready'],
    },
  },
  webos: {
    targetId: 'webos',
    label: 'Smart TV (webOS)',
    clientClass: CLIENT_CLASSES.SMART_TV,
    inputModalities: ['spatial', 'pointer', 'keyboard'],
    supportsPointer: true,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    safeAreaInsetPx: 32,
    backKeyCodes: [461, 27, 8],
    playbackProfile: {
      maxBitrateKbps: 6000,
      bufferGoalSec: 12,
      gapJumpToleranceSec: 0.8,
      lowMemoryMode: true,
      drmSystems: ['com.widevine.alpha', 'com.microsoft.playready'],
    },
  },
  vidaa: {
    targetId: 'vidaa',
    label: 'Smart TV (VIDAA)',
    clientClass: CLIENT_CLASSES.SMART_TV,
    inputModalities: ['spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    safeAreaInsetPx: 32,
    backKeyCodes: [27, 8, 461],
    playbackProfile: {
      maxBitrateKbps: 4500,
      bufferGoalSec: 10,
      gapJumpToleranceSec: 1.0,
      lowMemoryMode: true,
      drmSystems: ['com.widevine.alpha'],
    },
  },
  vizio: {
    targetId: 'vizio',
    label: 'Smart TV (Vizio)',
    clientClass: CLIENT_CLASSES.SMART_TV,
    inputModalities: ['spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    safeAreaInsetPx: 32,
    backKeyCodes: [27, 8],
    playbackProfile: {
      maxBitrateKbps: 5000,
      bufferGoalSec: 12,
      gapJumpToleranceSec: 0.8,
      lowMemoryMode: true,
      drmSystems: ['com.widevine.alpha'],
    },
  },
  sky: {
    targetId: 'sky',
    label: 'Set-Top / Smart TV (Sky)',
    clientClass: CLIENT_CLASSES.SMART_TV,
    inputModalities: ['spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    safeAreaInsetPx: 36,
    backKeyCodes: [27, 8],
    playbackProfile: {
      maxBitrateKbps: 6500,
      bufferGoalSec: 14,
      gapJumpToleranceSec: 0.6,
      lowMemoryMode: true,
      drmSystems: ['com.widevine.alpha', 'com.microsoft.playready'],
    },
  },
  titanos: {
    targetId: 'titanos',
    label: 'Smart TV (TitanOS)',
    clientClass: CLIENT_CLASSES.SMART_TV,
    inputModalities: ['spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    safeAreaInsetPx: 32,
    backKeyCodes: [27, 8, 461],
    playbackProfile: {
      maxBitrateKbps: 5500,
      bufferGoalSec: 12,
      gapJumpToleranceSec: 0.8,
      lowMemoryMode: true,
      drmSystems: ['com.widevine.alpha'],
    },
  },
  playstation: {
    targetId: 'playstation',
    label: 'Game Console (PlayStation)',
    clientClass: CLIENT_CLASSES.CONSOLE,
    inputModalities: ['gamepad', 'spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: true,
    requiresVirtualKeyboard: true,
    safeAreaInsetPx: 40,
    gamepadButtonLabels: { confirm: 'Cross', back: 'Circle', tabPrev: 'L1', tabNext: 'R1' },
    playbackProfile: {
      maxBitrateKbps: 15000,
      bufferGoalSec: 24,
      gapJumpToleranceSec: 0.4,
      lowMemoryMode: false,
      drmSystems: ['com.widevine.alpha', 'com.microsoft.playready'],
    },
  },
  xbox: {
    targetId: 'xbox',
    label: 'Game Console (Xbox)',
    clientClass: CLIENT_CLASSES.CONSOLE,
    inputModalities: ['gamepad', 'spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: true,
    requiresVirtualKeyboard: true,
    safeAreaInsetPx: 40,
    gamepadButtonLabels: { confirm: 'A', back: 'B', tabPrev: 'LB', tabNext: 'RB' },
    playbackProfile: {
      maxBitrateKbps: 15000,
      bufferGoalSec: 24,
      gapJumpToleranceSec: 0.4,
      lowMemoryMode: false,
      drmSystems: ['com.microsoft.playready', 'com.widevine.alpha'],
    },
  },
});

export function detectTargetPlatform({ userAgent = '', maxTouchPoints = 0 } = {}) {
  const ua = String(
    userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''),
  ).toLowerCase();

  if (ua.includes('tizen')) return 'tizen';
  if (ua.includes('web0s') || ua.includes('webos')) return 'webos';
  if (ua.includes('vidaa') || ua.includes('hisense')) return 'vidaa';
  if (ua.includes('vizio')) return 'vizio';
  if (ua.includes('titanos')) return 'titanos';
  if (ua.includes('playstation') || ua.includes('ps5') || ua.includes('ps4')) return 'playstation';
  if (ua.includes('xbox')) return 'xbox';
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
 * Shared components consume capabilities from this contract rather than
 * branching on vendor globals (`window.tizen`, `window.webOS`, `navigator.getGamepads`).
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

  const mergedPlayback = {
    ...baseProfile.playbackProfile,
    ...(overrides.playbackProfile || {}),
  };

  const capabilities = {
    ...baseProfile,
    ...overrides,
    targetId: resolvedTarget,
    packagedRuntime,
    playbackProfile: Object.freeze(mergedPlayback),
    lifecycle: Object.freeze({
      exitApp:
        lifecycle.exitApp ||
        (() => ({ exited: false, reason: 'No native exit hook registered for this host.' })),
      keepScreenAwake: lifecycle.keepScreenAwake || (() => () => undefined),
      isOnline:
        lifecycle.isOnline ||
        (() => (typeof navigator !== 'undefined' ? navigator.onLine !== false : true)),
    }),
  };

  return Object.freeze(capabilities);
}
