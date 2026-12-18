import type { VideoCapabilityProfile } from '@openwebclient/platform/types';
import type { DrmConfigInput } from '@openwebclient/media-core/types';

/** Minimal Shaka text track descriptor exposed for live and VOD caption selection. */
export interface ShakaTextTrackLike {
  id?: number;
  language?: string;
  label?: string | null;
  originalTextId?: string | null;
  mimeType?: string | null;
  active?: boolean;
}

/** Structural contract for a Shaka Player instance controlling ABR, audio, and text tracks. */
export interface ShakaPlayerInstanceLike {
  attach?(video: unknown): Promise<void>;
  configure?(config: Record<string, unknown>): void;
  load(streamUrl: string): Promise<void>;
  addEventListener?(type: string, listener: (ev: unknown) => void): void;
  removeEventListener?(type: string, listener: (ev: unknown) => void): void;
  getVariantTracks?(): Array<{ active?: boolean; height?: number; bandwidth?: number; videoCodec?: string }>;
  getAudioLanguages?(): string[];
  selectAudioLanguage?(lang: string): void;
  getTextTracks?(): ShakaTextTrackLike[];
  setTextTrackVisibility?(visible: boolean): void;
  selectTextLanguage?(lang: string): void;
  selectTextTrack?(track: ShakaTextTrackLike): void;
  getStats?(): unknown;
  destroy?(): Promise<void> | void;
}

/** Constructor signature for `shaka.Player` with static MSE capability check. */
export interface ShakaPlayerConstructorLike {
  new (video?: unknown): ShakaPlayerInstanceLike;
  isBrowserSupported?(): boolean;
  prototype?: { attach?: unknown };
}

/** Structural contract for the Shaka Player module namespace (`Player` + `polyfill`). */
export interface ShakaModuleLike {
  Player: ShakaPlayerConstructorLike;
  polyfill?: { installAll?: () => void };
}

/** Normalized Shaka Player ABR, streaming buffer, retry, and DRM license configuration. */
export interface ShakaConfig extends Record<string, unknown> {
  abr: { enabled: boolean; restrictions: { maxBandwidth: number } };
  manifest?: {
    retryParameters: { maxAttempts: number; baseDelay: number; backoffFactor: number };
  };
  streaming: {
    bufferingGoal: number;
    rebufferingGoal: number;
    bufferBehind: number;
    safeSeekOffset: number;
    jumpLargeGaps: boolean;
    gapDetectionThreshold: number;
    retryParameters: { maxAttempts: number; baseDelay: number; backoffFactor: number };
  };
  drm?: { servers: Record<string, string> };
}

export function buildShakaConfig(
  profile: Partial<VideoCapabilityProfile> = {},
  drm: DrmConfigInput | null = null,
): ShakaConfig {
  const maxBitrateKbps = profile?.maxBitrateKbps || 12000;
  const bufferGoalSec = profile?.bufferGoalSec || 20;
  const gapTolSec = profile?.gapJumpToleranceSec ?? 0.5;
  const lowMemory = Boolean(profile?.lowMemoryMode);

  const retryParameters = {
    maxAttempts: lowMemory ? 4 : 3,
    baseDelay: 500,
    backoffFactor: 2,
  };

  const config: ShakaConfig = {
    abr: {
      enabled: true,
      restrictions: { maxBandwidth: maxBitrateKbps * 1000 },
    },
    manifest: { retryParameters },
    streaming: {
      bufferingGoal: bufferGoalSec,
      rebufferingGoal: lowMemory ? 2 : 3,
      bufferBehind: lowMemory ? 12 : 30,
      safeSeekOffset: 5,
      jumpLargeGaps: true,
      gapDetectionThreshold: gapTolSec,
      retryParameters,
    },
  };

  if (drm && typeof drm === 'object') {
    const servers: Record<string, string> = {};
    if (drm.widevineUrl) servers['com.widevine.alpha'] = drm.widevineUrl;
    if (drm.playreadyUrl) servers['com.microsoft.playready'] = drm.playreadyUrl;
    if (drm.fairplayUrl) servers['com.apple.fps.1_0'] = drm.fairplayUrl;
    if (drm.servers && typeof drm.servers === 'object') {
      Object.assign(servers, drm.servers);
    }
    if (Object.keys(servers).length > 0) {
      config.drm = { servers };
    }
  }

  return config;
}

export async function resolveShakaModule(
  explicitModule: ShakaModuleLike | null = null,
): Promise<ShakaModuleLike | null> {
  if (explicitModule) return explicitModule;

  const globalShaka = (globalThis as { shaka?: ShakaModuleLike }).shaka;
  if (globalShaka?.Player) {
    return globalShaka;
  }

  try {
    const moduleName = 'shaka-player';
    const imported = (await import(moduleName)) as { default?: ShakaModuleLike } & Partial<ShakaModuleLike>;
    const mod = (imported?.default ?? imported) as ShakaModuleLike | undefined;
    if (mod?.Player) return mod;
  } catch {
    // Caller falls back cleanly when Shaka is not installed in bare mode.
  }

  return null;
}
