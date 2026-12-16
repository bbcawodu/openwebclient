import type { SkipSegment } from '@openwebclient/backend-contract/types';
import type { SubtitleStyleOptions } from '@openwebclient/media-core/types';

/** Content rating badge code, advisory descriptors, and display window in seconds. */
export interface ContentRatingAdvisory {
  rating?: string;
  descriptors?: readonly string[];
  visibleSec?: number;
}

/** Renderable view state synchronized into `SbcVideoPlayer` shadow DOM controls. */
export interface PlayerViewState {
  status: string;
  item?: { id?: string; title?: string; rating?: string; [key: string]: unknown } | null;
  positionSec: number;
  durationSec: number;
  playbackRate: number;
  playMethod: string;
  audioTrack: string;
  audioTracks: string[];
  subtitleTrack: string;
  subtitleTracks: string[];
  subtitleStyle: SubtitleStyleOptions;
  isLive: boolean;
  liveEdgeSec?: number | null;
  contentRating?: ContentRatingAdvisory | null;
  activeSkipSegment: SkipSegment | null;
  activeAdBreak: { remainingSec?: number; [key: string]: unknown } | null;
  upNextItem: { id?: string; title?: string; [key: string]: unknown } | null;
  upNextCountdownSec: number;
}

/** Initial idle `PlayerViewState` defaults applied before any media stream is loaded. */
export const DEFAULT_PLAYER_STATE: PlayerViewState = Object.freeze({
  status: 'idle',
  item: { title: 'No Media Loaded' },
  positionSec: 0,
  durationSec: 0,
  playbackRate: 1,
  playMethod: 'DirectStream',
  audioTrack: 'en-US',
  audioTracks: ['en-US'],
  subtitleTrack: 'off',
  subtitleTracks: ['off', 'en-US'],
  subtitleStyle: {
    fontSize: 'medium',
    backgroundOpacity: 0.75,
    edgeStyle: 'drop-shadow',
  },
  isLive: false,
  liveEdgeSec: null,
  contentRating: null,
  activeSkipSegment: null,
  activeAdBreak: null,
  upNextItem: null,
  upNextCountdownSec: 0,
});
