/** Skippable playback interval (e.g., intro, recap, or credits) in whole or fractional seconds. */
export interface SkipSegment {
  label: string;
  startSec: number;
  endSec: number;
}

/** Normalized episode record nested under a series or season catalog entry. */
export interface MediaEpisode {
  id: string;
  seasonId?: string;
  title: string;
  durationSec?: number;
  durationLabel?: string;
  [key: string]: unknown;
}

/** Normalized season grouping record associated with a multi-episode series item. */
export interface MediaSeason {
  id: string;
  title: string;
  seasonNumber?: number;
  [key: string]: unknown;
}

/** Canonical backend-agnostic media catalog item consumed across discovery, details, and playback UIs. */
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
  streamUrl?: string;
  streamFormat?: string;
  posterUrl?: string;
  backdropUrl?: string;
  previewUrl?: string;
  artSlug?: string;
  progressPct?: number;
  [key: string]: unknown;
}

/** Loose upstream catalog record accepting both OpenClient camelCase and Jellyfin PascalCase payloads. */
export interface RawMediaItemInput {
  id?: string | number;
  Id?: string | number;
  title?: string;
  Name?: string;
  kind?: string;
  Type?: string;
  libraryId?: string | null;
  ParentId?: string | null;
  synopsis?: string;
  Overview?: string;
  rating?: string;
  OfficialRating?: string;
  year?: number | null;
  ProductionYear?: number | null;
  genres?: readonly string[];
  Genres?: readonly string[];
  durationSec?: number;
  RunTimeTicks?: number;
  durationLabel?: string;
  resumeSec?: number;
  isLive?: boolean;
  played?: boolean;
  isFavorite?: boolean;
  UserData?: { PlaybackPositionTicks?: number; Played?: boolean; IsFavorite?: boolean };
  communityRating?: number | null;
  CommunityRating?: number | null;
  skipSegments?: readonly SkipSegment[];
  seasons?: readonly MediaSeason[];
  episodes?: readonly MediaEpisode[];
  tracks?: readonly unknown[];
  artist?: string | null;
  AlbumArtist?: string | null;
  album?: string | null;
  Album?: string | null;
  number?: string;
  streamUrl?: string;
  streamFormat?: string;
  posterUrl?: string;
  backdropUrl?: string;
  previewUrl?: string;
  artSlug?: string;
  progressPct?: number;
}
