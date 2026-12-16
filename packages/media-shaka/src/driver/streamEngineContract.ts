import type { EventBus } from '@openwebclient/core/types';
import type { VideoCapabilityProfile } from '@openwebclient/platform/types';
import type { DrmConfigInput, StreamAdapterLike, VideoElementLike } from '@openwebclient/media-core/types';

/**
 * Normalized playback stream descriptor inspected by `AdaptiveStreamEngine.canHandle`.
 */
export interface StreamSourceDescriptor {
  streamUrl: string;
  format?: string;
  drm?: DrmConfigInput | null;
}

/**
 * Attachment context passed to a selected `AdaptiveStreamEngine` when binding a stream.
 */
export interface StreamEngineAttachContext extends StreamSourceDescriptor {
  videoElement: VideoElementLike;
  profile: Partial<VideoCapabilityProfile>;
  eventBus?: EventBus | null;
}

/**
 * Pluggable adaptive transport & DRM engine boundary (e.g., Shaka MSE/EME, hls.js,
 * dash.js, Tizen AVPlay, or native HTML5 `<video>`) isolating playback orchestration
 * from third-party player SDKs.
 */
export interface AdaptiveStreamEngine {
  readonly id: string;
  canHandle(source: StreamSourceDescriptor): boolean;
  attach(context: StreamEngineAttachContext): Promise<StreamAdapterLike | null> | StreamAdapterLike | null;
}

/**
 * Ordered registry of `AdaptiveStreamEngine` plugins resolving the best available
 * transport engine for a stream with deterministic native HTML5 fallback.
 */
export interface StreamEngineRegistry {
  register(engine: AdaptiveStreamEngine): void;
  listEngines(): string[];
  selectEngine(source: StreamSourceDescriptor): AdaptiveStreamEngine;
  attachStream(context: StreamEngineAttachContext): Promise<{ activeEngine: string; adapter: StreamAdapterLike | null }>;
}

/**
 * Built-in fallback transport engine assigning `videoElement.src` directly for
 * progressive MP4/WebM or browser-native HLS playback.
 */
export const NATIVE_HTML5_STREAM_ENGINE: AdaptiveStreamEngine = Object.freeze({
  id: 'native-html5',
  canHandle: () => true,
  attach({ videoElement, streamUrl }: StreamEngineAttachContext): null {
    videoElement.src = streamUrl;
    videoElement.load?.();
    return null;
  },
});

export function isAdaptiveManifestUrl(streamUrl: string, format?: string): boolean {
  return (
    format === 'dash' ||
    format === 'hls' ||
    format === 'smooth' ||
    /\.mpd(?:$|\?)/i.test(streamUrl || '') ||
    /\.m3u8?(?:$|\?)/i.test(streamUrl || '') ||
    /\.ism(?:\/manifest|c)?(?:$|\?)/i.test(streamUrl || '')
  );
}

/**
 * Creates a priority-ordered `StreamEngineRegistry` that tries matching engines in order
 * and degrades gracefully to `NATIVE_HTML5_STREAM_ENGINE` if an adaptive SDK throws.
 */
export function createStreamEngineRegistry(
  initialEngines: ReadonlyArray<AdaptiveStreamEngine> = [],
): StreamEngineRegistry {
  const engines: AdaptiveStreamEngine[] = [...initialEngines];

  function register(engine: AdaptiveStreamEngine): void {
    if (!engine || typeof engine.id !== 'string' || !engine.id.trim()) {
      throw new TypeError('StreamEngineRegistry.register requires an engine with a non-empty id.');
    }

    const idx = engines.findIndex((existing) => existing.id === engine.id);
    if (idx >= 0) engines[idx] = engine;
    else engines.push(engine);
  }

  function selectEngine(source: StreamSourceDescriptor): AdaptiveStreamEngine {
    return engines.find((engine) => engine.canHandle(source)) ?? NATIVE_HTML5_STREAM_ENGINE;
  }

  async function attachStream(
    context: StreamEngineAttachContext,
  ): Promise<{ activeEngine: string; adapter: StreamAdapterLike | null }> {
    const candidates = engines.filter((engine) => engine.canHandle(context));

    for (const candidate of candidates) {
      try {
        const adapter = await candidate.attach(context);
        return { activeEngine: candidate.id, adapter };
      } catch {
        continue;
      }
    }

    const adapter = await NATIVE_HTML5_STREAM_ENGINE.attach(context);
    return { activeEngine: NATIVE_HTML5_STREAM_ENGINE.id, adapter };
  }

  return Object.freeze({
    register,
    listEngines: () => [...engines.map((e) => e.id), NATIVE_HTML5_STREAM_ENGINE.id],
    selectEngine,
    attachStream,
  });
}
