import type { EventBus } from '../../core/types.ts';
import type { VideoCapabilityProfile } from '../../platform/types.ts';
import { createShakaEngineAdapter, type ShakaModuleLike } from '../shaka/index.ts';
import type { DrmConfigInput, StreamAdapterLike, VideoElementLike } from '../types.ts';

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
  shakaModule,
  shakaFactory,
  dashFactory,
  hlsFactory,
  useShakaByDefault,
}: AttachStreamOptions): Promise<{ activeEngine: string; adapter: StreamAdapterLike | null }> {
  const isAdaptive =
    format === 'dash' ||
    format === 'hls' ||
    /\.mpd(?:$|\?)/i.test(streamUrl || '') ||
    /\.m3u8(?:$|\?)/i.test(streamUrl || '');

  if (format === 'dash' && typeof dashFactory === 'function') {
    const adapter = await dashFactory({ videoElement, streamUrl, profile, drm });
    return { activeEngine: 'dash', adapter };
  }
  if (format === 'hls' && typeof hlsFactory === 'function') {
    const adapter = await hlsFactory({ videoElement, streamUrl, profile, drm });
    return { activeEngine: 'hls', adapter };
  }
  if (isAdaptive && (typeof shakaFactory === 'function' || useShakaByDefault)) {
    try {
      const adapter =
        typeof shakaFactory === 'function'
          ? await shakaFactory({ videoElement, streamUrl, profile, drm, eventBus })
          : await createShakaEngineAdapter({
              videoElement,
              streamUrl,
              profile,
              drm,
              shakaModule,
              eventBus,
            });
      return { activeEngine: 'shaka', adapter };
    } catch {
      videoElement.src = streamUrl;
      videoElement.load?.();
      return { activeEngine: 'native-html5', adapter: null };
    }
  }

  videoElement.src = streamUrl;
  videoElement.load?.();
  return { activeEngine: 'native-html5', adapter: null };
}
