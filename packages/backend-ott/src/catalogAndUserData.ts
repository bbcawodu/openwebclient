import { normalizeMediaItem, type RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import type { HomeFeedResult, JsonHttpRequest } from '@openwebclient/backend-contract/types';
import { createStreamingOttUserData } from './userData.ts';

interface OttHomeFeedResponse {
  hero?: RawMediaItemInput;
  continue_watching?: RawMediaItemInput[];
  next_up?: RawMediaItemInput[];
  rails?: Array<{ id: string; title: string; items?: RawMediaItemInput[] }>;
}

interface OttItemsResponse {
  items?: RawMediaItemInput[];
  total?: number;
}

export function createStreamingOttCatalogAndUserData({
  request,
}: {
  request: JsonHttpRequest;
}) {
  return {
    catalog: {
      async getLibraries() {
        return [
          { id: 'all', name: 'All Series & Films', kind: 'mixed' },
          { id: 'simulcast', name: 'Current Season', kind: 'series' },
          { id: 'live', name: 'Live Channels', kind: 'livetv' },
        ];
      },
      async getHomeFeed(): Promise<HomeFeedResult> {
        const data = await request<OttHomeFeedResponse>('GET', '/content/v2/discover/home_feed');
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
      async browse({
        libraryId,
        genre,
        sort = 'popularity',
        page = 1,
        pageSize = 24,
      }: {
        libraryId?: string;
        genre?: string;
        sort?: string;
        page?: number;
        pageSize?: number;
      } = {}) {
        const data = await request<OttItemsResponse>('GET', '/content/v2/discover/browse', {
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
      async getItemDetails(itemId: string) {
        const data = await request<RawMediaItemInput>(
          'GET',
          `/content/v2/cms/objects/${encodeURIComponent(itemId)}`,
        );
        return normalizeMediaItem(data);
      },
      async getSeasons(seriesId: string) {
        const data = await request<{ items?: unknown[] }>(
          'GET',
          `/content/v2/cms/series/${encodeURIComponent(seriesId)}/seasons`,
        );
        return data.items || [];
      },
      async getEpisodes(seasonId: string) {
        const data = await request<OttItemsResponse>(
          'GET',
          `/content/v2/cms/seasons/${encodeURIComponent(seasonId)}/episodes`,
        );
        return (data.items || []).map(normalizeMediaItem);
      },
      async getSimilar(itemId: string) {
        const data = await request<OttItemsResponse>(
          'GET',
          `/content/v2/discover/similar_to/${encodeURIComponent(itemId)}`,
        );
        return (data.items || []).map(normalizeMediaItem);
      },
      async search(query: string) {
        const data = await request<OttItemsResponse>('GET', '/content/v2/discover/search', {
          query: { q: query },
        });
        return (data.items || []).map(normalizeMediaItem);
      },
    },
    userData: createStreamingOttUserData(request),
  };
}
