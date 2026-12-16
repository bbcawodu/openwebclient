import type {
  IframeElementLike,
  YouTubeEmbedAdapter,
  YouTubeEmbedDescriptor,
} from './networkStreamTypes.ts';

const YOUTUBE_POST_ORIGIN = 'https://www.youtube-nocookie.com';

function sendYouTubeCommand(iframe: IframeElementLike, func: string, args: unknown[] = []): void {
  iframe.contentWindow?.postMessage(
    JSON.stringify({ event: 'command', func, args }),
    YOUTUBE_POST_ORIGIN,
  );
}

/**
 * Binds a privacy-enhanced YouTube IFrame embed and exposes transport controls
 * (`play`, `pause`, `seekTo`, `mute`, `unMute`, `setPlaybackRate`, `destroy`) via `postMessage`.
 */
export function createYouTubeEmbedAdapter(
  iframe: IframeElementLike,
  descriptor: YouTubeEmbedDescriptor,
): YouTubeEmbedAdapter {
  iframe.src = descriptor.embedUrl;
  if (iframe.style) iframe.style.display = 'block';

  const adapter: YouTubeEmbedAdapter = {
    engine: 'youtube-embed',
    videoId: descriptor.videoId,
    embedUrl: descriptor.embedUrl,
    play: () => sendYouTubeCommand(iframe, 'playVideo'),
    pause: () => sendYouTubeCommand(iframe, 'pauseVideo'),
    seekTo: (seconds: number) => sendYouTubeCommand(iframe, 'seekTo', [Math.max(0, Number(seconds) || 0), true]),
    mute: () => sendYouTubeCommand(iframe, 'mute'),
    unMute: () => sendYouTubeCommand(iframe, 'unMute'),
    setPlaybackRate: (rate: number) =>
      sendYouTubeCommand(iframe, 'setPlaybackRate', [Math.max(0.25, Math.min(2, Number(rate) || 1))]),
    getAudioLanguages: () => [],
    getTextTracks: () => [],
    getStats: () => ({ engine: 'youtube-embed', videoId: descriptor.videoId, isLive: descriptor.isLive }),
    destroy() {
      iframe.src = 'about:blank';
      if (iframe.style) iframe.style.display = 'none';
    },
  };

  return Object.freeze(adapter);
}
