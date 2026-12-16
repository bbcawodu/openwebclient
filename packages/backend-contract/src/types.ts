import type { MediaItem, SkipSegment } from './mediaTypes.ts';

export type {
  MediaEpisode,
  MediaItem,
  MediaSeason,
  SkipSegment,
} from './mediaTypes.ts';

/** Declarative feature flags advertised by a backend adapter so UI flows avoid backend identity checks. */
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

/** Per-request JSON payload, query parameters, auth toggle, and abort/timeout options passed to `JsonHttpRequest`. */
export interface HttpRequestOptions {
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  auth?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export type JsonHttpRequest = <T = Record<string, unknown>>(
  method: string,
  pathname: string,
  options?: HttpRequestOptions,
) => Promise<T>;

/** Authenticated account identity returned by backend auth domains. */
export interface BackendUser {
  id: string;
  name?: string;
  email?: string;
  plan?: string;
  isAdmin: boolean;
}

/** Household or server user profile entry selectable within a backend session. */
export interface ProfileRecord {
  id?: string;
  name?: string;
  maturity?: string;
  avatar?: string;
  [key: string]: unknown;
}

/** Resolved stream manifest, tracks, DRM, trickplay, and ad-break metadata for starting playback. */
export interface PlaybackInfoResult {
  itemId: string;
  mediaSourceId?: string;
  playSessionId?: string | null;
  streamUrl: string;
  format: string;
  playMethod: string;
  transcodeReasons?: string[];
  container?: string;
  videoCodec?: string;
  audioCodec?: string;
  assSubtitleUrl?: string | null;
  fontAttachmentUrls?: string[];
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

/** Structured home screen payload pairing a featured hero with continue-watching, next-up, and curated rails. */
export interface HomeFeedResult {
  hero: MediaItem | null;
  continueWatching: MediaItem[];
  nextUp: MediaItem[];
  rails: Array<{ id: string; title: string; items: MediaItem[] }>;
}

/** Dependency-inversion contract implemented by all interchangeable media backend adapters. */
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
