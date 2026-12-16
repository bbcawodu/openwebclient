import type { EventBus } from '@openwebclient/core/types';
import type { VideoCapabilityProfile } from '@openwebclient/platform/types';
import { createShakaStreamEngine, type ShakaModuleLike } from '../shaka/index.ts';
import type { DrmConfigInput, StreamAdapterLike, VideoElementLike } from '@openwebclient/media-core/types';
import {
  createStreamEngineRegistry,
  isAdaptiveManifestUrl,
  type AdaptiveStreamEngine,
} from './streamEngineContract.ts';

export type EngineFactoryFn = (args: {
  videoElement: VideoElementLike;
  streamUrl: string;
  profile: Partial<VideoCapabilityProfile>;
  drm: DrmConfigInput | null;
  eventBus?: EventBus | null;
}) => Promise<StreamAdapterLike> | StreamAdapterLike;

/** Parameters controlling adaptive engine selection and media stream attachment. */
export interface AttachStreamOptions {
  videoElement: VideoElementLike;
  streamUrl: string;
  format?: string;
  drm?: DrmConfigInput | null;
  profile: Partial<VideoCapabilityProfile>;
  eventBus?: EventBus | null;
  engines?: ReadonlyArray<AdaptiveStreamEngine>;
  shakaModule?: ShakaModuleLike | null;
  shakaFactory?: EngineFactoryFn | null;
  dashFactory?: EngineFactoryFn | null;
  hlsFactory?: EngineFactoryFn | null;
  useShakaByDefault?: boolean;
}

export async function attachStreamToVideo({
  videoElement,
  streamUrl,
  format = 'direct',
  drm = null,
  profile,
  eventBus,
  engines,
  shakaModule,
  shakaFactory,
  dashFactory,
  hlsFactory,
  useShakaByDefault,
}: AttachStreamOptions): Promise<{ activeEngine: string; adapter: StreamAdapterLike | null }> {
  const registered: AdaptiveStreamEngine[] = engines ? [...engines] : [];

  if (typeof dashFactory === 'function') {
    registered.push({
      id: 'dash',
      canHandle: (src) => src.format === 'dash',
      attach: (ctx) => dashFactory({ videoElement: ctx.videoElement, streamUrl: ctx.streamUrl, profile: ctx.profile, drm: ctx.drm ?? null }),
    });
  }

  if (typeof hlsFactory === 'function') {
    registered.push({
      id: 'hls',
      canHandle: (src) => src.format === 'hls',
      attach: (ctx) => hlsFactory({ videoElement: ctx.videoElement, streamUrl: ctx.streamUrl, profile: ctx.profile, drm: ctx.drm ?? null }),
    });
  }

  if (typeof shakaFactory === 'function') {
    registered.push({
      id: 'shaka',
      canHandle: (src) => isAdaptiveManifestUrl(src.streamUrl, src.format),
      attach: (ctx) => shakaFactory({ videoElement: ctx.videoElement, streamUrl: ctx.streamUrl, profile: ctx.profile, drm: ctx.drm ?? null, eventBus: ctx.eventBus }),
    });
  } else if (useShakaByDefault) {
    registered.push(createShakaStreamEngine({ shakaModule }));
  }

  const registry = createStreamEngineRegistry(registered);

  return registry.attachStream({ videoElement, streamUrl, format, drm, profile, eventBus });
}
