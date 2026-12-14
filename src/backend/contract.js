/**
 * Canonical Dependency Injection contract (`MediaBackendContract`) enabling
 * `shared-browser-client-components` and `best-media-software-system-ever` to run
 * seamlessly against either a Streaming OTT / SVOD backend API OR a Jellyfin server
 * (or any custom backend implementing this contract).
 */

export const REQUIRED_BACKEND_DOMAINS = Object.freeze([
  'auth',
  'profiles',
  'catalog',
  'userData',
  'playback',
  'liveTv',
  'syncPlay',
  'sessions',
  'downloads',
  'admin',
]);

export const DEFAULT_BACKEND_CAPABILITIES = Object.freeze({
  emailPasswordAuth: true,
  devicePinAuth: false,
  qrPairing: false,
  quickConnect: false,
  multiProfile: false,
  multiLibrary: false,
  directPlayTranscode: false,
  liveTvEpg: false,
  dvrTimers: false,
  syncPlay: false,
  remoteCast: false,
  offlineDownloads: false,
  audioQueue: false,
  collections: false,
  playlists: false,
  concurrentStreamLease: false,
  adBreaks: false,
  markPlayed: false,
  reviewsAndRatings: false,
  serverAdmin: false,
});

export function createCapabilityMap(overrides = {}) {
  return Object.freeze({ ...DEFAULT_BACKEND_CAPABILITIES, ...overrides });
}

export function assertMediaBackendContract(adapter) {
  if (!adapter || typeof adapter !== 'object') {
    throw new Error('Injected media backend adapter must be an object.');
  }
  if (!adapter.id || typeof adapter.id !== 'string') {
    throw new Error('Injected media backend adapter must define a string "id".');
  }
  if (!adapter.capabilities || typeof adapter.capabilities !== 'object') {
    throw new Error(`Backend "${adapter.id}" must expose a "capabilities" map.`);
  }
  for (const domain of REQUIRED_BACKEND_DOMAINS) {
    if (!adapter[domain] || typeof adapter[domain] !== 'object') {
      throw new Error(`Backend "${adapter.id}" is missing required domain "${domain}".`);
    }
  }
  return adapter;
}

/**
 * Normalizes disparate media records (Streaming OTT CMS or Jellyfin BaseItemDto)
 * into a single canonical item shape consumed by all client views and Web Components.
 */
export function normalizeMediaItem(raw = {}) {
  const runtimeTicks = typeof raw.RunTimeTicks === 'number' ? raw.RunTimeTicks : null;
  const durationSec =
    typeof raw.durationSec === 'number'
      ? raw.durationSec
      : runtimeTicks !== null
        ? Math.round(runtimeTicks / 10_000_000)
        : 0;
  const resumeSec =
    typeof raw.resumeSec === 'number'
      ? raw.resumeSec
      : typeof raw.UserData?.PlaybackPositionTicks === 'number'
        ? Math.round(raw.UserData.PlaybackPositionTicks / 10_000_000)
        : 0;

  return {
    id: String(raw.id ?? raw.Id ?? ''),
    title: String(raw.title ?? raw.Name ?? 'Untitled'),
    kind: String(raw.kind ?? raw.Type ?? 'MEDIA').toUpperCase(),
    libraryId: raw.libraryId ?? raw.ParentId ?? null,
    synopsis: String(raw.synopsis ?? raw.Overview ?? ''),
    rating: String(raw.rating ?? raw.OfficialRating ?? 'NR'),
    year: raw.year ?? raw.ProductionYear ?? null,
    genres: Array.isArray(raw.genres)
      ? raw.genres
      : Array.isArray(raw.Genres)
        ? raw.Genres
        : [],
    durationSec,
    durationLabel:
      raw.durationLabel ||
      (raw.isLive ? 'LIVE' : durationSec > 0 ? `${Math.max(1, Math.round(durationSec / 60))}m` : '—'),
    resumeSec,
    isLive: Boolean(raw.isLive || raw.Type === 'TvChannel'),
    played: Boolean(raw.played ?? raw.UserData?.Played ?? false),
    isFavorite: Boolean(raw.isFavorite ?? raw.UserData?.IsFavorite ?? false),
    communityRating: raw.communityRating ?? raw.CommunityRating ?? null,
    skipSegments: Array.isArray(raw.skipSegments) ? raw.skipSegments : [],
    seasons: Array.isArray(raw.seasons) ? raw.seasons : [],
    episodes: Array.isArray(raw.episodes) ? raw.episodes : [],
    tracks: Array.isArray(raw.tracks) ? raw.tracks : [],
    artist: raw.artist ?? raw.AlbumArtist ?? null,
    album: raw.album ?? raw.Album ?? null,
  };
}
