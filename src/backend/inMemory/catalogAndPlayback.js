import { OPEN_REFERENCE_STREAMS, buildSampleWebVtt } from '../seedData.js';

export function createInMemoryCatalogAndPlayback(store) {
  const { catalogItems, liveChannels, watchlistIds, playedIds, watchHistory, isJellyfin } =
    store;

  return {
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
            {
              id: 'rail-featured',
              title: isJellyfin ? 'Recently Added in Libraries' : 'Featured Releases',
              items: hydrated,
            },
            {
              id: 'rail-science',
              title: 'Science & Engineering',
              items: hydrated.filter(
                (i) => i.genres.includes('Science') || i.genres.includes('Engineering'),
              ),
            },
          ].filter((r) => r.items.length > 0),
        };
      },
      async browse({ libraryId, genre, sort = 'title' } = {}) {
        let list = catalogItems.slice();
        if (libraryId && libraryId !== 'all') {
          list = list.filter((i) => i.libraryId === libraryId);
        }
        if (genre) {
          list = list.filter((i) =>
            i.genres.some((g) => g.toLowerCase() === genre.toLowerCase()),
          );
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
        return {
          ...found,
          isFavorite: watchlistIds.has(found.id),
          played: playedIds.has(found.id),
        };
      },
      async getSeasons(seriesId) {
        return catalogItems.find((i) => i.id === seriesId)?.seasons || [];
      },
      async getEpisodes(seriesId) {
        return catalogItems.find((i) => i.id === seriesId)?.episodes || [];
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

    playback: {
      async resolvePlaybackInfo(itemId, { lowMemoryMode = false } = {}) {
        const item =
          catalogItems.find((i) => i.id === itemId) ||
          liveChannels.find((c) => c.id === itemId) ||
          catalogItems[0];
        const useHls = isJellyfin;
        return {
          itemId: item.id,
          streamUrl: useHls ? OPEN_REFERENCE_STREAMS.hls : OPEN_REFERENCE_STREAMS.dash,
          format: useHls ? 'hls' : 'dash',
          playMethod: isJellyfin
            ? lowMemoryMode
              ? 'Transcode'
              : 'DirectPlay'
            : 'DirectStream',
          audioTracks: ['en-US', 'ja-JP', 'es-419'],
          subtitleTracks: ['off', 'en-US', 'es-419', 'fr-FR'],
          sampleSubtitlesVtt: buildSampleWebVtt(item.title, useHls ? 'HLS' : 'MPEG-DASH'),
          skipSegments: item.skipSegments || [],
          trickplayCues: [
            { startSec: 0, endSec: 60, spriteUrl: `./trickplay/${item.id}/0.jpg` },
            { startSec: 60, endSec: 120, spriteUrl: `./trickplay/${item.id}/1.jpg` },
          ],
          adBreaks: isJellyfin
            ? []
            : [{ id: 'ad-midroll', startSec: 600, remainingSec: 15 }],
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
  };
}
