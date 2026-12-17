import { OPEN_REFERENCE_STREAMS, buildSampleWebVtt } from '../seedData.ts';
import type { HomeFeedResult, MediaItem, PlaybackInfoResult } from '../types.ts';
import type { InMemoryStore } from './authAndProfiles.ts';

export function createInMemoryCatalogAndPlayback(store: InMemoryStore) {
  const { catalogItems, liveChannels, watchlistIds, playedIds, watchHistory, isJellyfin } = store;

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
      async getHomeFeed(): Promise<HomeFeedResult> {
        const hydrated = catalogItems.map((i) => ({
          ...i,
          isFavorite: watchlistIds.has(i.id),
          played: playedIds.has(i.id),
        }));
        const continueWatching = hydrated.filter((i) => i.resumeSec > 0);
        const nextUp = hydrated.filter((i) => i.kind === 'SERIES');

        return {
          hero: hydrated[0] ?? null,
          continueWatching,
          nextUp,
          rails: [
            { id: 'rail-continue', title: 'Continue Watching', items: continueWatching },
            {
              id: 'rail-anime',
              title: isJellyfin ? 'Open Anime & Classic Animation' : 'Anime & Action Simulcasts',
              items: hydrated.filter((i) => i.genres.includes('Anime')).slice(0, 16),
            },
            {
              id: 'rail-combat',
              title: 'Classic Boxing & Combat Sports',
              items: hydrated.filter((i) => i.genres.includes('Boxing') || i.genres.includes('Combat') || i.genres.includes('MMA')).slice(0, 16),
            },
            {
              id: 'rail-cyber',
              title: 'Sci-Fi & Cyberpunk Cinema',
              items: hydrated.filter((i) => i.genres.includes('Sci-Fi') || i.genres.includes('Cyberpunk')).slice(0, 16),
            },
            {
              id: 'rail-noir',
              title: 'Classic Cinema & Film Noir',
              items: hydrated.filter((i) => i.genres.includes('Noir') || i.genres.includes('Thriller')).slice(0, 16),
            },
            {
              id: 'rail-cosmos',
              title: 'Space, Science & Engineering Docs',
              items: hydrated.filter((i) => i.genres.includes('Space') || i.genres.includes('Science') || i.genres.includes('Engineering')).slice(0, 16),
            },
            {
              id: 'rail-nature',
              title: 'Nature & World Expeditions',
              items: hydrated.filter((i) => i.genres.includes('Nature')).slice(0, 16),
            },
            {
              id: 'rail-music',
              title: 'Music, Concerts & Synthwave',
              items: hydrated.filter((i) => i.genres.includes('Music') || i.genres.includes('Concert') || i.genres.includes('Ambient')).slice(0, 16),
            },
            {
              id: 'rail-arena',
              title: 'Sports Arena & Live Broadcasts',
              items: hydrated.filter((i) => i.genres.includes('Arena') || i.genres.includes('Sports')).slice(0, 16),
            },
            {
              id: 'rail-featured',
              title: isJellyfin ? `Complete Media Library (${hydrated.length})` : `Full Catalog Showcase (${hydrated.length})`,
              items: hydrated.slice(0, 24),
            },
          ].filter((r) => r.items.length > 0),
        };
      },
      async browse({
        libraryId,
        genre,
        sort = 'title',
      }: { libraryId?: string; genre?: string; sort?: string } = {}) {
        let list = catalogItems.slice();
        if (libraryId && libraryId !== 'all') list = list.filter((i) => i.libraryId === libraryId);
        if (genre) {
          list = list.filter((i) => i.genres.some((g) => g.toLowerCase() === genre.toLowerCase()));
        }
        if (sort === 'rating') list.sort((a, b) => (b.communityRating || 0) - (a.communityRating || 0));
        else list.sort((a, b) => a.title.localeCompare(b.title));
        return { items: list, total: list.length };
      },
      async getItemDetails(itemId: string): Promise<MediaItem | null> {
        const found = catalogItems.find((i) => i.id === itemId) ?? catalogItems[0];
        if (!found) return null;
        return { ...found, isFavorite: watchlistIds.has(found.id), played: playedIds.has(found.id) };
      },
      async getSeasons(seriesId: string) {
        return catalogItems.find((i) => i.id === seriesId)?.seasons ?? [];
      },
      async getEpisodes(seriesId: string) {
        return catalogItems.find((i) => i.id === seriesId)?.episodes ?? [];
      },
      async getSimilar(itemId: string) {
        return catalogItems.filter((i) => i.id !== itemId).slice(0, 3);
      },
      async search(query: string) {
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
      async resolvePlaybackInfo(
        itemId: string,
        { lowMemoryMode = false }: { lowMemoryMode?: boolean } = {},
      ): Promise<PlaybackInfoResult> {
        const item =
          catalogItems.find((i) => i.id === itemId) ??
          liveChannels.find((c) => c.id === itemId) ??
          catalogItems[0];
        const resolvedId = item?.id ?? itemId;
        const resolvedTitle = item?.title ?? 'Reference Media';
        const customUrl = typeof item?.['streamUrl'] === 'string' ? item['streamUrl'] : null;
        const customFmt = typeof item?.['streamFormat'] === 'string' ? item['streamFormat'] : null;

        const useJellyfinHls = isJellyfin && resolvedId === 'feature-001' && customFmt === 'dash';
        const streamUrl = useJellyfinHls
          ? OPEN_REFERENCE_STREAMS.hls
          : (customUrl ?? (isJellyfin ? OPEN_REFERENCE_STREAMS.hls : OPEN_REFERENCE_STREAMS.dash));
        const format = useJellyfinHls
          ? 'hls'
          : (customFmt ?? (isJellyfin ? 'hls' : 'dash'));

        return {
          itemId: resolvedId,
          streamUrl,
          format,
          playMethod: isJellyfin ? (lowMemoryMode ? 'Transcode' : 'DirectPlay') : 'DirectStream',
          audioTracks: ['en-US', 'ja-JP', 'es-419'],
          subtitleTracks: ['off', 'en-US', 'es-419', 'fr-FR'],
          sampleSubtitlesVtt: buildSampleWebVtt(resolvedTitle, format.toUpperCase()),
          skipSegments: item?.skipSegments ?? [],
          trickplayCues: [
            { startSec: 0, endSec: 60, spriteUrl: `./trickplay/${resolvedId}/0.jpg` },
            { startSec: 60, endSec: 120, spriteUrl: `./trickplay/${resolvedId}/1.jpg` },
          ],
          adBreaks: isJellyfin ? [] : [{ id: 'ad-midroll', startSec: 600, remainingSec: 15 }],
          maxConcurrentStreams: 4,
          activeStreams: 1,
        };
      },
      async reportProgress({ itemId, positionSec }: { itemId: string; positionSec: number }) {
        const item = catalogItems.find((i) => i.id === itemId);
        if (item) {
          item.resumeSec = positionSec;
          const idx = watchHistory.findIndex((h) => h.id === itemId);
          if (idx >= 0) watchHistory.splice(idx, 1);
          watchHistory.unshift({ ...item, resumeSec: positionSec });
        }
        return { recorded: true, positionSec };
      },
      async stopPlayback({ itemId, positionSec }: { itemId: string; positionSec: number }) {
        return { stopped: true, itemId, positionSec };
      },
    },
  };
}
