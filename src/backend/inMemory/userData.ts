import type { InMemoryStore } from './authAndProfiles.ts';

export function createInMemoryUserData(store: InMemoryStore) {
  const { catalogItems, watchlistIds, playedIds, watchHistory, ratings, playlists } = store;

  return {
    async getWatchlist() {
      return catalogItems.filter((i) => watchlistIds.has(i.id));
    },
    async toggleWatchlist(itemId: string, add?: boolean) {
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
    async setPlayed(itemId: string, played: boolean) {
      if (played) playedIds.add(itemId);
      else playedIds.delete(itemId);
      return { itemId, played: Boolean(played) };
    },
    async rateItem(itemId: string, rating: number) {
      ratings.set(itemId, rating);
      return { itemId, rating };
    },
    async getPlaylists() {
      return playlists.slice();
    },
    async createPlaylist({ name, itemIds = [] }: { name: string; itemIds?: string[] }) {
      const pl = { id: `pl-${playlists.length + 1}`, name, itemIds };
      playlists.push(pl);
      return pl;
    },
  };
}
