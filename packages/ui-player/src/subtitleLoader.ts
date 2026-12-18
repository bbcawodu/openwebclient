import { fetchTextWithTimeout } from '@openwebclient/backend-contract/httpErrors';
import {
  createLazyJassubBridge,
  type JassubConstructorLike,
} from '@openwebclient/media-core/jellyfin/lazyJassubLoader';
import { parseSubtitles } from '@openwebclient/media-core/subtitleParser';
import type { VideoPlayerHostLike } from './constants.ts';

/** Options for loading sidecar WebVTT/SRT/ASS subtitles into a video player host. */
export interface LoadSubtitlesInput {
  subtitlesText?: string | null;
  subtitlesUrl?: string | null;
  assSubtitleUrl?: string | null;
  fontAttachmentUrls?: ReadonlyArray<string>;
  jassubLoader?: () => Promise<JassubConstructorLike | null>;
}

/** Loads sidecar WebVTT/SRT/ASS cues into `host`, classifying fetch/parse/render failures cleanly. */
export async function loadPlayerSubtitles(
  host: VideoPlayerHostLike,
  input: LoadSubtitlesInput,
): Promise<void> {
  host._subtitleLoadError = null;

  if (input.assSubtitleUrl) {
    try {
      const rawAss = await fetchTextWithTimeout(input.assSubtitleUrl, { timeoutMs: 8000 });
      if (!rawAss) {
        host._subtitleLoadError = { kind: 'fetch-error', message: 'ASS subtitle URL returned empty response' };
        return;
      }

      host._cues = parseSubtitles(rawAss);
      if (host._cues.length === 0) {
        host._subtitleLoadError = { kind: 'parse-error', message: 'ASS subtitle source contained 0 valid cues' };
      }

      host._assBridge?.destroy();
      const bridge = await createLazyJassubBridge({
        video: host._els?.video ?? null,
        fonts: input.fontAttachmentUrls ?? [],
        loadConstructor: input.jassubLoader,
      });
      bridge.loadAssTrack(rawAss);
      host._assBridge = bridge;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      host._subtitleLoadError = {
        kind: host._cues.length > 0 ? 'render-error' : 'fetch-error',
        message: msg || 'ASS subtitle loading failed',
      };
    }
    return;
  }

  if (input.subtitlesText) {
    host._cues = parseSubtitles(input.subtitlesText);
    if (host._cues.length === 0) {
      host._subtitleLoadError = { kind: 'parse-error', message: 'Provided subtitle text contained 0 valid cues' };
    }
    return;
  }

  if (input.subtitlesUrl) {
    try {
      const rawSubtitles = await fetchTextWithTimeout(input.subtitlesUrl, { timeoutMs: 8000 });
      host._cues = rawSubtitles ? parseSubtitles(rawSubtitles) : [];
      if (!rawSubtitles) {
        host._subtitleLoadError = { kind: 'fetch-error', message: 'Subtitle URL returned empty response or failed HTTP fetch' };
      } else if (host._cues.length === 0) {
        host._subtitleLoadError = { kind: 'parse-error', message: 'Subtitle file parsed with 0 valid cues' };
      }
    } catch (err: unknown) {
      host._cues = [];
      host._subtitleLoadError = {
        kind: 'fetch-error',
        message: err instanceof Error ? err.message : String(err),
      };
    }
    return;
  }

  host._cues = [];
}

/** Binds native `<video>.textTracks` `addtrack` and `cuechange` events for immediate embedded caption sync. */
export function bindNativeTextTrackListeners(
  host: VideoPlayerHostLike,
  onTracksChanged: () => void,
): () => void {
  const cleanups: Array<() => void> = [];
  const list = host._els?.video?.textTracks as
    | (TextTrackList & {
        addEventListener?(ev: string, fn: EventListener): void;
        removeEventListener?(ev: string, fn: EventListener): void;
      })
    | undefined;
  if (!list) return () => {};

  const attached = new WeakSet<object>();
  const onCueChange = (): void => { host.updateCaption(); };
  const attachAll = (): void => {
    for (const track of Array.from(list)) {
      if (attached.has(track)) continue;
      attached.add(track);
      track.addEventListener?.('cuechange', onCueChange);
      cleanups.push(() => track.removeEventListener?.('cuechange', onCueChange));
    }
  };

  attachAll();
  const onAddTrack = (): void => {
    attachAll();
    onTracksChanged();
  };

  list.addEventListener?.('addtrack', onAddTrack);
  if (list.removeEventListener) cleanups.push(() => list.removeEventListener?.('addtrack', onAddTrack));
  return () => { for (const fn of cleanups) fn(); };
}
