export interface SkipSegment {
  label: string;
  startSec: number;
  endSec: number;
}

export interface MediaEpisode {
  id: string;
  seasonId?: string;
  title: string;
  durationSec?: number;
  durationLabel?: string;
  [key: string]: unknown;
}

export interface MediaSeason {
  id: string;
  title: string;
  seasonNumber?: number;
  [key: string]: unknown;
}

export interface MediaItem {
  id: string;
  title: string;
  kind: string;
  libraryId: string | null;
  synopsis: string;
  rating: string;
  year: number | null;
  genres: string[];
  durationSec: number;
  durationLabel: string;
  resumeSec: number;
  isLive: boolean;
  played: boolean;
  isFavorite: boolean;
  communityRating: number | null;
  skipSegments: SkipSegment[];
  seasons: MediaSeason[];
  episodes: MediaEpisode[];
  tracks: unknown[];
  artist: string | null;
  album: string | null;
  number?: string;
  [key: string]: unknown;
}

export interface BackendCapabilities {
  readonly emailPasswordAuth: boolean;
  readonly devicePinAuth: boolean;
  readonly qrPairing: boolean;
  readonly quickConnect: boolean;
  readonly multiProfile: boolean;
  readonly multiLibrary: boolean;
  readonly directPlayTranscode: boolean;
  readonly liveTvEpg: boolean;
  readonly dvrTimers: boolean;
  readonly syncPlay: boolean;
  readonly remoteCast: boolean;
  readonly offlineDownloads: boolean;
  readonly audioQueue: boolean;
  readonly collections: boolean;
  readonly playlists: boolean;
  readonly concurrentStreamLease: boolean;
  readonly adBreaks: boolean;
  readonly markPlayed: boolean;
  readonly reviewsAndRatings: boolean;
  readonly serverAdmin: boolean;
}

export interface HttpRequestOptions {
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  auth?: boolean;
}

export type JsonHttpRequest = <T = Record<string, unknown>>(
  method: string,
  pathname: string,
  options?: HttpRequestOptions,
) => Promise<T>;

export interface BackendUser {
  id: string;
  name?: string;
  email?: string;
  plan?: string;
  isAdmin: boolean;
}

export interface ProfileRecord {
  id?: string;
  name?: string;
  maturity?: string;
  avatar?: string;
  [key: string]: unknown;
}

export interface PlaybackInfoResult {
  itemId: string;
  mediaSourceId?: string;
  playSessionId?: string | null;
  streamUrl: string;
  format: string;
  playMethod: string;
  sessionToken?: string;
  drm?: unknown;
  audioTracks: string[];
  subtitleTracks: string[];
  sampleSubtitlesVtt?: string;
  skipSegments: SkipSegment[];
  trickplayCues: Array<Record<string, unknown>>;
  adBreaks: Array<Record<string, unknown>>;
  maxConcurrentStreams?: number;
  activeStreams?: number;
}

export interface HomeFeedResult {
  hero: MediaItem | null;
  continueWatching: MediaItem[];
  nextUp: MediaItem[];
  rails: Array<{ id: string; title: string; items: MediaItem[] }>;
}

export interface MediaBackendContract {
  readonly id: string;
  readonly label?: string;
  readonly flavor?: string;
  readonly buildAuthHeader?: () => string;
  readonly capabilities: Readonly<BackendCapabilities>;
  readonly auth: Record<string, (...args: never[]) => unknown>;
  readonly profiles: Record<string, (...args: never[]) => unknown>;
  readonly catalog: Record<string, (...args: never[]) => unknown>;
  readonly userData: Record<string, (...args: never[]) => unknown>;
  readonly playback: Record<string, (...args: never[]) => unknown>;
  readonly liveTv: Record<string, (...args: never[]) => unknown>;
  readonly syncPlay: Record<string, (...args: never[]) => unknown>;
  readonly sessions: Record<string, (...args: never[]) => unknown>;
  readonly downloads: Record<string, (...args: never[]) => unknown>;
  readonly admin: Record<string, (...args: never[]) => unknown>;
}
