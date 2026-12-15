import { DRM } from '../enums.ts';
import type { VideoCapabilityProfile } from '../types.ts';

export const NOT_SET_CONSTANT = 'NOT_SET';
export const DEFAULT_DEVICE_TYPE = 'desktop-web';

/**
 * Declarative playback & memory capability profile consumed by the media engine
 * instead of platform identity conditionals (RFC-001 §6.2).
 */
export const DEFAULT_VIDEO_CAPABILITY_PROFILE: VideoCapabilityProfile = Object.freeze({
  maxBitrateKbps: 16000,
  bufferGoalSec: 30,
  gapJumpToleranceSec: 0.3,
  lowMemoryMode: false,
  reduceVideoMemory: false,
  legacyDeviceCompatibility: false,
  adVideoFormats: ['mp4', 'dash'],
  adVideoMaxResolution: 1080,
  adVideoMaxBitrate: Infinity,
  drmSystems: [DRM.WIDEVINE, DRM.FAIRPLAY, DRM.PLAYREADY],
});

/** Mid-bitrate playback profile tuned for mobile web browsers (8 Mbps cap, 20 s buffer). */
export const MOBILE_VIDEO_CAPABILITY_PROFILE: VideoCapabilityProfile = Object.freeze({
  ...DEFAULT_VIDEO_CAPABILITY_PROFILE,
  maxBitrateKbps: 8000,
  bufferGoalSec: 20,
  drmSystems: [DRM.WIDEVINE, DRM.FAIRPLAY],
});

/** Memory-conscious 720p ad / 6 Mbps playback profile for standard Smart TV runtimes. */
export const SMART_TV_VIDEO_CAPABILITY_PROFILE: VideoCapabilityProfile = Object.freeze({
  ...DEFAULT_VIDEO_CAPABILITY_PROFILE,
  maxBitrateKbps: 6000,
  bufferGoalSec: 12,
  gapJumpToleranceSec: 0.8,
  lowMemoryMode: true,
  reduceVideoMemory: false,
  legacyDeviceCompatibility: true,
  adVideoMaxResolution: 720,
  adVideoMaxBitrate: 4000,
  drmSystems: [DRM.WIDEVINE, DRM.PLAYREADY],
});

/** Aggressive low-memory playback profile for constrained legacy Smart TV hardware. */
export const LOW_SPEC_VIDEO_CAPABILITY_PROFILE: VideoCapabilityProfile = Object.freeze({
  ...SMART_TV_VIDEO_CAPABILITY_PROFILE,
  maxBitrateKbps: 4500,
  bufferGoalSec: 10,
  gapJumpToleranceSec: 1.0,
  reduceVideoMemory: true,
  adVideoMaxResolution: 480,
  adVideoMaxBitrate: 3000,
  drmSystems: [DRM.WIDEVINE],
});

/** High-bitrate playback profile tuned for PlayStation and Xbox living-room consoles. */
export const CONSOLE_VIDEO_CAPABILITY_PROFILE: VideoCapabilityProfile = Object.freeze({
  ...DEFAULT_VIDEO_CAPABILITY_PROFILE,
  maxBitrateKbps: 15000,
  bufferGoalSec: 24,
  gapJumpToleranceSec: 0.4,
  drmSystems: [DRM.WIDEVINE, DRM.PLAYREADY],
});
