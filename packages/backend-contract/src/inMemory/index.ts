import {
  assertMediaBackendContract,
  createCapabilityMap,
  normalizeMediaItem,
  type RawMediaItemInput,
} from '../contract.ts';
import {
  DEFAULT_EPG,
  DEFAULT_LIVE_CHANNELS,
  DEFAULT_SEED_ITEMS,
  type EpgProgram,
} from '../seedData.ts';
import { createInMemoryAuthAndProfiles, type InMemoryStore } from './authAndProfiles.ts';
import { createInMemoryCatalogAndPlayback } from './catalogAndPlayback.ts';
import { createInMemoryEcosystem } from './ecosystem.ts';
import { createInMemoryUserData } from './userData.ts';

/** Seed overrides and backend flavor (`jellyfin` or `streaming-ott`) for the local DI backend. */
export interface CreateInMemoryBackendOptions {
  flavor?: 'jellyfin' | 'streaming-ott' | string;
  items?: ReadonlyArray<RawMediaItemInput>;
  channels?: ReadonlyArray<RawMediaItemInput>;
  epg?: ReadonlyArray<EpgProgram>;
}

export function createInMemoryBackendAdapter({
  flavor = 'jellyfin',
  items = DEFAULT_SEED_ITEMS,
  channels = DEFAULT_LIVE_CHANNELS,
  epg = DEFAULT_EPG,
}: CreateInMemoryBackendOptions = {}) {
  const isJellyfin = flavor === 'jellyfin';
  const store: InMemoryStore = {
    isJellyfin,
    catalogItems: items.map(normalizeMediaItem),
    liveChannels: channels.map(normalizeMediaItem),
    guidePrograms: epg.map((p) => ({ ...p })),
    session: {
      authenticated: true,
      user: {
        id: isJellyfin ? 'jf-admin-1' : 'ott-acct-1',
        name: isJellyfin ? 'Local Server Admin' : 'OTT Subscriber',
        isAdmin: isJellyfin,
        plan: isJellyfin ? 'self-hosted' : 'premium',
      },
      activeProfileId: 'profile-primary',
    },
    profiles: [
      { id: 'profile-primary', name: 'Primary', maturity: 'All Ratings', avatar: 'A' },
      { id: 'profile-family', name: 'Family', maturity: 'PG & Under', avatar: 'F' },
    ],
    watchlistIds: new Set(['feature-001']),
    playedIds: new Set(),
    watchHistory: [],
    ratings: new Map(),
    playlists: [
      { id: 'pl-1', name: 'Reference Playlist', itemIds: ['feature-001', 'music-003'] },
    ],
    timers: [],
    syncGroups: [
      {
        id: 'sync-room-1',
        name: 'Friday Watch Party',
        members: ['Primary', 'Guest-2'],
        state: 'paused',
        positionSec: 120,
      },
    ],
    remoteSessions: [
      {
        id: 'sess-living-room',
        deviceName: 'Living Room Smart TV (Tizen)',
        client: 'OpenClient Media',
        nowPlaying: null,
      },
      {
        id: 'sess-console',
        deviceName: 'Game Console (PlayStation)',
        client: 'OpenClient Media',
        nowPlaying: null,
      },
    ],
    libraryRefreshCount: 0,
  };

  const id = isJellyfin ? 'jellyfin-in-memory' : 'streaming-ott-in-memory';
  const adapter = {
    id,
    flavor,
    label: isJellyfin
      ? 'Jellyfin Server (Local DI Simulation)'
      : 'Streaming OTT / SVOD (Local DI Simulation)',
    capabilities: createCapabilityMap({
      emailPasswordAuth: true,
      devicePinAuth: !isJellyfin,
      qrPairing: true,
      quickConnect: isJellyfin,
      multiProfile: !isJellyfin,
      multiLibrary: isJellyfin,
      directPlayTranscode: isJellyfin,
      liveTvEpg: true,
      dvrTimers: isJellyfin,
      syncPlay: isJellyfin,
      remoteCast: isJellyfin,
      offlineDownloads: true,
      audioQueue: isJellyfin,
      collections: true,
      playlists: true,
      concurrentStreamLease: !isJellyfin,
      adBreaks: !isJellyfin,
      markPlayed: true,
      reviewsAndRatings: !isJellyfin,
      serverAdmin: isJellyfin,
    }),
    ...createInMemoryAuthAndProfiles(store),
    ...createInMemoryCatalogAndPlayback(store),
    userData: createInMemoryUserData(store),
    ...createInMemoryEcosystem(store, () => id),
  };

  return assertMediaBackendContract(adapter);
}
