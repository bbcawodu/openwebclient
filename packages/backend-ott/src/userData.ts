import { normalizeMediaItem, type RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import type { JsonHttpRequest } from '@openwebclient/backend-contract/types';

interface OttItemsResponse {
  items?: RawMediaItemInput[];
  total?: number;
}

export function createStreamingOttUserData(request: JsonHttpRequest) {
  return {
    async getWatchlist() {
      const data = await request<OttItemsResponse>('GET', '/content/v2/discover/watchlist');
      return (data.items || []).map(normalizeMediaItem);
    },
    async toggleWatchlist(itemId: string, add = true) {
      if (add) {
        await request('POST', '/content/v2/discover/watchlist', { body: { content_id: itemId } });
      } else {
        await request('DELETE', `/content/v2/discover/watchlist/${encodeURIComponent(itemId)}`);
      }
      return { itemId, inWatchlist: add };
    },
    async getWatchHistory() {
      const data = await request<OttItemsResponse>('GET', '/content/v2/discover/watch-history');
      return (data.items || []).map(normalizeMediaItem);
    },
    async clearWatchHistory() {
      await request('DELETE', '/content/v2/discover/watch-history');
      return { cleared: true };
    },
    async setPlayed(itemId: string, played: boolean) {
      await request('POST', `/content/v2/discover/playheads/${encodeURIComponent(itemId)}`, {
        body: { fully_watched: Boolean(played) },
      });
      return { itemId, played: Boolean(played) };
    },
    async rateItem(itemId: string, rating: number) {
      await request('PUT', `/content-reviews/v2/user/rating/${encodeURIComponent(itemId)}`, {
        body: { rating },
      });
      return { itemId, rating };
    },
    async getPlaylists() {
      const data = await request<{ items?: unknown[] }>('GET', '/content/v2/discover/custom-lists');
      return data.items || [];
    },
    async createPlaylist({ name, itemIds = [] }: { name: string; itemIds?: string[] }) {
      return request('POST', '/content/v2/discover/custom-lists', {
        body: { title: name, item_ids: itemIds },
      });
    },
  };
}
