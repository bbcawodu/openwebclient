import type {
  AdaptiveStreamEngine,
  StreamEngineAttachContext,
  StreamSourceDescriptor,
} from '../driver/streamEngineContract.ts';
import { isAdaptiveManifestUrl } from '../driver/streamEngineContract.ts';
import type { ShakaModuleLike } from './buildShakaConfig.ts';
import { createShakaEngineAdapter } from './createShakaEngineAdapter.ts';

/**
 * Configuration options for wrapping Google Shaka Player behind the vendor-neutral
 * `AdaptiveStreamEngine` transport interface.
 */
export interface ShakaStreamEngineOptions {
  shakaModule?: ShakaModuleLike | null;
}

/**
 * Creates a pluggable `AdaptiveStreamEngine` backed by Google Shaka Player for DASH/HLS
 * adaptive bitrate streaming, EME DRM negotiation, and multi-track selection.
 */
export function createShakaStreamEngine(options: ShakaStreamEngineOptions = {}): AdaptiveStreamEngine {
  const engine: AdaptiveStreamEngine = {
    id: 'shaka',
    canHandle: ({ streamUrl, format }: StreamSourceDescriptor) => isAdaptiveManifestUrl(streamUrl, format),
    attach: ({ videoElement, streamUrl, profile, drm, eventBus }: StreamEngineAttachContext) =>
      createShakaEngineAdapter({
        videoElement,
        streamUrl,
        profile,
        drm: drm ?? null,
        shakaModule: options.shakaModule ?? null,
        eventBus: eventBus ?? null,
      }),
  };

  return Object.freeze(engine);
}
