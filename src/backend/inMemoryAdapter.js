import {
  assertMediaBackendContract,
  createCapabilityMap,
  normalizeMediaItem,
} from './contract.js';

const DEFAULT_SEED_ITEMS = [
  {
    id: 'feature-001',
    title: 'Atmospheric Physics: Field Recordings',
    kind: 'MOVIE',
    libraryId: 'lib-movies',
    rating: 'PG',
    year: 2026,
    genres: ['Documentary', 'Science'],
    durationSec: 3420,
    resumeSec: 420,
    synopsis: 'Reference documentary stream demonstrating DirectPlay, adaptive ABR, skip segments, and trickplay cues.',
    skipSegments: [
      { label: 'Intro', startSec: 20, endSec: 75 },
      { label: 'Credits', startSec: 3320, endSec: 3420 },
    ],
    communityRating: 4.8,
  },
  {
    id: 'series-002',
    title: 'Systems Architecture Foundations',
    kind: 'SERIES',
    libraryId: 'lib-shows',
    rating: 'G',
    year: 2026,
    genres: ['Education', 'Engineering'],
    durationSec: 2700,
    synopsis: 'Modular multi-season lecture series covering dependency inversion, edge caching, and media delivery.',
    seasons: [{ id: 's-201', title: 'Season 1', seasonNumber: 1 }],
    episodes: [
      { id: 'ep-201', seasonId: 's-201', title: 'S1E1: Dependency Inversion', durationSec: 1350, durationLabel: '22m' },
      { id: 'ep-202', seasonId: 's-201', title: 'S1E2: Edge Cache Discipline', durationSec: 1350, durationLabel: '23m' },
    ],
    communityRating: 4.9,
  },
  {
    id: 'music-003',
    title: 'Ambient Telemetry Suite',
    kind: 'AUDIO',
    libraryId: 'lib-music',
    artist: 'OpenClient Ensemble',
    album: 'Reference Acoustics Vol. 1',
    rating: 'G',
    year: 2026,
    genres: ['Ambient', 'Instrumental'],
    durationSec: 264,
    synopsis: 'Lossless audio track for testing persistent audio queue and mini-player controls.',
  },
  {
    id: 'doc-004',
    title: 'Marine Acoustics Archive',
    kind: 'MOVIE',
    libraryId: 'lib-movies',
    rating: 'G',
    year: 2025,
    genres: ['Documentary', 'Nature'],
    durationSec: 3100,
    synopsis: 'Deep-ocean acoustic field survey.',
    communityRating: 4.6,
  },
  {
    id: 'doc-005',
    title: 'Precision Optics & Microscopy',
    kind: 'MOVIE',
    libraryId: 'lib-movies',
    rating: 'PG',
    year: 2026,
    genres: ['Science'],
    durationSec: 2880,
    synopsis: 'High-contrast imaging study.',
    communityRating: 4.7,
  },
];

const DEFAULT_LIVE_CHANNELS = [
  { id: 'ch-101', number: '101', title: 'Open Observatory Live', kind: 'LIVE', isLive: true, rating: 'NR' },
  { id: 'ch-102', number: '102', title: 'Public Science Broadcast', kind: 'LIVE', isLive: true, rating: 'G' },
];

const DEFAULT_EPG = [
  { id: 'prog-1', channelId: 'ch-101', title: 'Orbital Weather Briefing', startIso: '2026-12-14T18:00:00Z', endIso: '2026-12-14T19:00:00Z' },
  { id: 'prog-2', channelId: 'ch-101', title: 'Deep Space Telemetry Feed', startIso: '2026-12-14T19:00:00Z', endIso: '2026-12-14T20:00:00Z' },
  { id: 'prog-3', channelId: 'ch-102', title: 'Optics Lab Live Demo', startIso: '2026-12-14T18:00:00Z', endIso: '2026-12-14T19:30:00Z' },
];

/**
 * Zero-network deterministic DI backend implementing the full `MediaBackendContract`
 * in either `'ott'` (Streaming OTT / SVOD) or `'jellyfin'` (Self-Hosted Jellyfin Server)
 * capability flavor — ideal for interactive Workbench demos, local previews, and tests.
 */
export function createInMemoryBackendAdapter({
  flavor = 'jellyfin',
  items = DEFAULT_SEED_ITEMS,
  channels = DEFAULT_LIVE_CHANNELS,
  epg = DEFAULT_EPG,
} = {}) {
  const isJellyfin = flavor === 'jellyfin';
  const catalogItems = items.map(normalizeMediaItem);
  const liveChannels = channels.map(normalizeMediaItem);
  const guidePrograms = epg.map((p) => ({ ...p }));

  let session = {
    authenticated: true,
    user: {
      id: isJellyfin ? 'jf-admin-1' : 'ott-acct-1',
      name: isJellyfin ? 'Local Server Admin' : 'OTT Subscriber',
      isAdmin: isJellyfin,
      plan: isJellyfin ? 'self-hosted' : 'premium',
    },
    activeProfileId: 'profile-primary',
  };

  const profiles = [
    { id: 'profile-primary', name: 'Primary', maturity: 'All Ratings', avatar: 'A' },
    { id: 'profile-family', name: 'Family', maturity: 'PG & Under', avatar: 'F' },
  ];
  const watchlistIds = new Set(['feature-001']);
  const playedIds = new Set();
  const watchHistory = [];
  const ratings = new Map();
  const playlists = [{ id: 'pl-1', name: 'Reference Playlist', itemIds: ['feature-001', 'music-003'] }];
  const timers = [];
  const syncGroups = [
    { id: 'sync-room-1', name: 'Friday Watch Party', members: ['Primary', 'Guest-2'], state: 'paused', positionSec: 120 },
  ];
  const remoteSessions = [
    { id: 'sess-living-room', deviceName: 'Living Room Smart TV (Tizen)', client: 'OpenClient Media', nowPlaying: null },
    { id: 'sess-console', deviceName: 'Game Console (PlayStation)', client: 'OpenClient Media', nowPlaying: null },
  ];
  let libraryRefreshCount = 0;

  const adapter = {
    id: isJellyfin ? 'jellyfin-in-memory' : 'streaming-ott-in-memory',
    flavor,
    label: isJellyfin ? 'Jellyfin Server (Local DI Simulation)' : 'Streaming OTT / SVOD (Local DI Simulation)',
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

    auth: {
      getSession: () => ({ ...session }),
      async signInWithPassword({ username, email }) {
        session = {
          ...session,
          authenticated: true,
          user: { ...session.user, name: username || email || session.user.name },
        };
        return { authenticated: true, user: session.user };
      },
      async initiateQuickConnect() {
        return { code: '842-917', secret: 'qc-local-secret' };
      },
      async pollQuickConnect() {
        session = { ...session, authenticated: true };
        return { authenticated: true, user: session.user };
      },
      async initiateDeviceCode() {
        return { code: 'OPEN-4821', deviceCode: 'dev-4821', verificationUrl: 'https://activate.example.com' };
      },
      async pollDeviceCode() {
        session = { ...session, authenticated: true };
        return { authenticated: true, user: session.user };
      },
      async signOut() {
        session = { ...session, authenticated: false };
        return { authenticated: false };
      },
    },

    profiles: {
      async list() {
        return profiles.slice();
      },
      async select(profileId) {
        session = { ...session, activeProfileId: profileId };
        return { activeProfileId: profileId };
      },
      async upsert(profile) {
        const idx = profiles.findIndex((p) => p.id === profile.id);
        if (idx >= 0) {
          profiles[idx] = { ...profiles[idx], ...profile };
          return profiles[idx];
        }
        const created = { id: `profile-${profiles.length + 1}`, maturity: 'Standard', ...profile };
        profiles.push(created);
        return created;
      },
      async remove(profileId) {
        const idx = profiles.findIndex((p) => p.id === profileId);
        if (idx >= 0) profiles.splice(idx, 1);
        return { removed: profileId };
      },
    },

    catalog: {
      async getLibraries() {
        return isJellyfin
          ? [
              { id: 'lib-movies', name: 'Movies', kind: 'movies' },
              { id: 'lib-shows', name: 'TV Shows', kind: 'tvshows' },
              { id: 'lib-music', name: 'Music', kind: 'music' },
              { id: 'lib-livetv', name: 'Live TV', kind: 'livetv' },
            ]
          : [
              { id: 'all', name: 'Featured & Simulcasts', kind: 'mixed' },
              { id: 'lib-shows', name: 'Series', kind: 'tvshows' },
              { id: 'lib-movies', name: 'Films', kind: 'movies' },
            ];
      },
      async getHomeFeed() {
        const hydrated = catalogItems.map((i) => ({
          ...i,
          isFavorite: watchlistIds.has(i.id),
          played: playedIds.has(i.id),
        }));
        const continueWatching = hydrated.filter((i) => i.resumeSec > 0);
        const nextUp = hydrated.filter((i) => i.kind === 'SERIES');
        return {
          hero: hydrated[0] || null,
          continueWatching,
          nextUp,
          rails: [
            { id: 'rail-continue', title: 'Continue Watching', items: continueWatching },
            { id: 'rail-featured', title: isJellyfin ? 'Recently Added in Libraries' : 'Featured Releases', items: hydrated },
            { id: 'rail-science', title: 'Science & Engineering', items: hydrated.filter((i) => i.genres.includes('Science') || i.genres.includes('Engineering')) },
          ].filter((r) => r.items.length > 0),
        };
      },
      async browse({ libraryId, genre, sort = 'title' } = {}) {
        let list = catalogItems.slice();
        if (libraryId && libraryId !== 'all') {
          list = list.filter((i) => i.libraryId === libraryId);
        }
        if (genre) {
          list = list.filter((i) => i.genres.some((g) => g.toLowerCase() === genre.toLowerCase()));
        }
        if (sort === 'rating') {
          list.sort((a, b) => (b.communityRating || 0) - (a.communityRating || 0));
        } else {
          list.sort((a, b) => a.title.localeCompare(b.title));
        }
        return { items: list, total: list.length };
      },
      async getItemDetails(itemId) {
        const found = catalogItems.find((i) => i.id === itemId) || catalogItems[0];
        return { ...found, isFavorite: watchlistIds.has(found.id), played: playedIds.has(found.id) };
      },
      async getSeasons(seriesId) {
        const item = catalogItems.find((i) => i.id === seriesId);
        return item?.seasons || [];
      },
      async getEpisodes(seriesId) {
        const item = catalogItems.find((i) => i.id === seriesId);
        return item?.episodes || [];
      },
      async getSimilar(itemId) {
        return catalogItems.filter((i) => i.id !== itemId).slice(0, 3);
      },
      async search(query) {
        const q = String(query || '').trim().toLowerCase();
        if (!q) return catalogItems.slice();
        return catalogItems.filter(
          (i) =>
            i.title.toLowerCase().includes(q) ||
            i.synopsis.toLowerCase().includes(q) ||
            i.genres.some((g) => g.toLowerCase().includes(q)),
        );
      },
    },

    userData: {
      async getWatchlist() {
        return catalogItems.filter((i) => watchlistIds.has(i.id));
      },
      async toggleWatchlist(itemId, add) {
        const next = add !== undefined ? Boolean(add) : !watchlistIds.has(itemId);
        if (next) watchlistIds.add(itemId);
        else watchlistIds.delete(itemId);
        return { itemId, inWatchlist: next };
      },
      async getWatchHistory() {
        return watchHistory.slice();
      },
      async clearWatchHistory() {
        watchHistory.length = 0;
        return { cleared: true };
      },
      async setPlayed(itemId, played) {
        if (played) playedIds.add(itemId);
        else playedIds.delete(itemId);
        return { itemId, played: Boolean(played) };
      },
      async rateItem(itemId, rating) {
        ratings.set(itemId, rating);
        return { itemId, rating };
      },
      async getPlaylists() {
        return playlists.slice();
      },
      async createPlaylist({ name, itemIds = [] }) {
        const pl = { id: `pl-${playlists.length + 1}`, name, itemIds };
        playlists.push(pl);
        return pl;
      },
    },

    playback: {
      async resolvePlaybackInfo(itemId, { lowMemoryMode = false } = {}) {
        const item = catalogItems.find((i) => i.id === itemId) || liveChannels.find((c) => c.id === itemId) || catalogItems[0];
        // Open CORS-enabled Google Shaka public reference streams (DASH & HLS)
        // so hitting Play in a real browser immediately decodes real adaptive video + audio
        const openDashUrl = 'https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd';
        const openHlsUrl = 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8';
        const useHls = isJellyfin;
        const sampleVtt = `WEBVTT

00:00:00.500 --> 00:00:05.000
OpenClient Media — Adaptive Shaka Player (${useHls ? 'HLS' : 'MPEG-DASH'})

00:00:05.500 --> 00:00:12.000
Now playing: ${item.title}

00:00:12.500 --> 00:00:22.000
Live WebVTT captions synced directly to HTML5 video timeupdate.`;

        return {
          itemId: item.id,
          streamUrl: useHls ? openHlsUrl : openDashUrl,
          format: useHls ? 'hls' : 'dash',
          playMethod: isJellyfin ? (lowMemoryMode ? 'Transcode' : 'DirectPlay') : 'DirectStream',
          audioTracks: ['en-US', 'ja-JP', 'es-419'],
          subtitleTracks: ['off', 'en-US', 'es-419', 'fr-FR'],
          sampleSubtitlesVtt: sampleVtt,
          skipSegments: item.skipSegments || [],
          trickplayCues: [
            { startSec: 0, endSec: 60, spriteUrl: `./trickplay/${item.id}/0.jpg` },
            { startSec: 60, endSec: 120, spriteUrl: `./trickplay/${item.id}/1.jpg` },
          ],
          adBreaks: isJellyfin ? [] : [{ id: 'ad-midroll', startSec: 600, remainingSec: 15 }],
          maxConcurrentStreams: 4,
          activeStreams: 1,
        };
      },
      async reportProgress({ itemId, positionSec }) {
        const item = catalogItems.find((i) => i.id === itemId);
        if (item) {
          item.resumeSec = positionSec;
          const idx = watchHistory.findIndex((h) => h.id === itemId);
          if (idx >= 0) watchHistory.splice(idx, 1);
          watchHistory.unshift({ ...item, resumeSec: positionSec });
        }
        return { recorded: true, positionSec };
      },
      async stopPlayback({ itemId, positionSec }) {
        return { stopped: true, itemId, positionSec };
      },
    },

    liveTv: {
      async getChannels() {
        return liveChannels.slice();
      },
      async getGuide() {
        return guidePrograms.slice();
      },
      async listTimers() {
        return timers.slice();
      },
      async scheduleTimer({ programId, channelId, name }) {
        const timer = { id: `timer-${timers.length + 1}`, programId, channelId, name, status: 'Scheduled' };
        timers.push(timer);
        return timer;
      },
      async cancelTimer(timerId) {
        const idx = timers.findIndex((t) => t.id === timerId);
        if (idx >= 0) timers.splice(idx, 1);
        return { cancelled: timerId };
      },
    },

    syncPlay: {
      async listGroups() {
        return syncGroups.slice();
      },
      async createGroup({ name }) {
        const group = { id: `sync-room-${syncGroups.length + 1}`, name, members: [session.user.name], state: 'paused', positionSec: 0 };
        syncGroups.push(group);
        return group;
      },
      async joinGroup({ groupId }) {
        const group = syncGroups.find((g) => g.id === groupId);
        if (!group) throw new Error(`SyncPlay group "${groupId}" not found.`);
        if (!group.members.includes(session.user.name)) group.members.push(session.user.name);
        return { ...group };
      },
      async leaveGroup() {
        return { left: true };
      },
      async sendCommand({ groupId, command, positionSec }) {
        const group = syncGroups.find((g) => g.id === groupId) || syncGroups[0];
        if (command === 'play') group.state = 'playing';
        if (command === 'pause') group.state = 'paused';
        if (command === 'seek' && typeof positionSec === 'number') group.positionSec = positionSec;
        return { ...group };
      },
    },

    sessions: {
      async listRemoteSessions() {
        return remoteSessions.slice();
      },
      async sendRemoteCommand({ sessionId, command, itemId }) {
        const target = remoteSessions.find((s) => s.id === sessionId);
        if (!target) throw new Error(`Session "${sessionId}" not found.`);
        if (command === 'playItem') target.nowPlaying = itemId;
        return { sessionId, command, itemId, ok: true };
      },
    },

    downloads: {
      async requestOfflineEntitlement(itemId) {
        return { itemId, downloadUrl: `./offline/${itemId}.mp4`, expiresInHours: 72 };
      },
    },

    admin: {
      async getServerInfo() {
        return {
          provider: adapter.id,
          version: '10.10.0-sim',
          libraryRefreshCount,
          activeSessions: remoteSessions.length,
        };
      },
      async triggerLibraryRefresh() {
        libraryRefreshCount += 1;
        return { refreshStarted: true, libraryRefreshCount };
      },
    },
  };

  return assertMediaBackendContract(adapter);
}
