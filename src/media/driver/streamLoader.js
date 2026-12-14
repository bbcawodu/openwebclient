import { createShakaEngineAdapter } from '../shaka/index.js';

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
}) {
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
