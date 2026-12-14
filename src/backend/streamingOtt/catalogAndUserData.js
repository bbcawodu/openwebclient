import { normalizeMediaItem } from '../contract.js';

export function createStreamingOttCatalogAndUserData({ request }) {
  return {
    catalog: {
      async getLibraries() {
        return [
          { id: 'all', name: 'All Series & Films', kind: 'mixed' },
          { id: 'simulcast', name: 'Current Season', kind: 'series' },
          { id: 'live', name: 'Live Channels', kind: 'livetv' },
        ];
      },
      async getHomeFeed() {
        const data = await request('GET', '/content/v2/discover/home_feed');
        return {
          hero: data.hero ? normalizeMediaItem(data.hero) : null,
          continueWatching: (data.continue_watching || []).map(normalizeMediaItem),
          nextUp: (data.next_up || []).map(normalizeMediaItem),
          rails: (data.rails || []).map((r) => ({
            id: r.id,
            title: r.title,
            items: (r.items || []).map(normalizeMediaItem),
          })),
        };
      },
      async browse({ libraryId, genre, sort = 'popularity', page = 1, pageSize = 24 } = {}) {
        const data = await request('GET', '/content/v2/discover/browse', {
          query: {
            category: libraryId,
            genre,
            sort_by: sort,
            start: (page - 1) * pageSize,
            n: pageSize,
          },
        });
        return {
          items: (data.items || []).map(normalizeMediaItem),
          total: data.total ?? (data.items || []).length,
        };
      },
      async getItemDetails(itemId) {
        const data = await request(
          'GET',
          `/content/v2/cms/objects/${encodeURIComponent(itemId)}`,
        );
        return normalizeMediaItem(data);
      },
      async getSeasons(seriesId) {
        const data = await request(
          'GET',
          `/content/v2/cms/series/${encodeURIComponent(seriesId)}/seasons`,
        );
        return data.items || [];
      },
      async getEpisodes(seasonId) {
        const data = await request(
          'GET',
          `/content/v2/cms/seasons/${encodeURIComponent(seasonId)}/episodes`,
        );
        return (data.items || []).map(normalizeMediaItem);
      },
      async getSimilar(itemId) {
        const data = await request(
          'GET',
          `/content/v2/discover/similar_to/${encodeURIComponent(itemId)}`,
        );
        return (data.items || []).map(normalizeMediaItem);
      },
      async search(query) {
        const data = await request('GET', '/content/v2/discover/search', {
          query: { q: query },
        });
        return (data.items || []).map(normalizeMediaItem);
      },
    },

    userData: {
      async getWatchlist() {
        const data = await request('GET', '/content/v2/discover/watchlist');
        return (data.items || []).map(normalizeMediaItem);
      },
      async toggleWatchlist(itemId, add = true) {
        if (add) {
          await request('POST', '/content/v2/discover/watchlist', {
            body: { content_id: itemId },
          });
        } else {
          await request(
            'DELETE',
            `/content/v2/discover/watchlist/${encodeURIComponent(itemId)}`,
          );
        }
        return { itemId, inWatchlist: add };
      },
      async getWatchHistory() {
        const data = await request('GET', '/content/v2/discover/watch-history');
        return (data.items || []).map(normalizeMediaItem);
      },
      async clearWatchHistory() {
        await request('DELETE', '/content/v2/discover/watch-history');
        return { cleared: true };
      },
      async setPlayed(itemId, played) {
        await request(
          'POST',
          `/content/v2/discover/playheads/${encodeURIComponent(itemId)}`,
          { body: { fully_watched: Boolean(played) } },
        );
        return { itemId, played: Boolean(played) };
      },
      async rateItem(itemId, rating) {
        await request(
          'PUT',
          `/content-reviews/v2/user/rating/${encodeURIComponent(itemId)}`,
          { body: { rating } },
        );
        return { itemId, rating };
      },
      async getPlaylists() {
        const data = await request('GET', '/content/v2/discover/custom-lists');
        return data.items || [];
      },
      async createPlaylist({ name, itemIds = [] }) {
        return request('POST', '/content/v2/discover/custom-lists', {
          body: { title: name, item_ids: itemIds },
        });
      },
    },
  };
}
