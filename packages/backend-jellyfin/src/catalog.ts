import { normalizeMediaItem, type RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import type { HomeFeedResult, JsonHttpRequest } from '@openwebclient/backend-contract/types';
import type { JellyfinAdapterState } from './authAndProfiles.ts';

interface JellyfinItemsResponse {
  Items?: RawMediaItemInput[];
  TotalRecordCount?: number;
}

interface JellyfinViewRecord {
  Id: string;
  Name: string;
  CollectionType?: string;
}

interface JellyfinSearchHint {
  Id?: string;
  ItemId?: string;
  Name?: string;
  Type?: string;
  ProductionYear?: number;
}

export function createJellyfinCatalog({
  request,
  state,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
}) {
  const uid = () => encodeURIComponent(state.userId ?? '');

  return {
    async getLibraries() {
      const data = await request<{ Items?: JellyfinViewRecord[] }>('GET', `/Users/${uid()}/Views`);
      return (data.Items || []).map((v) => ({
        id: v.Id,
        name: v.Name,
        kind: v.CollectionType || 'mixed',
      }));
    },
    async getHomeFeed(): Promise<HomeFeedResult> {
      const userIdEnc = uid();
      const [resumeData, nextUpData, latestData] = await Promise.all([
        request<JellyfinItemsResponse>('GET', `/Users/${userIdEnc}/Items/Resume`, {
          query: { Limit: 12, Recursive: true },
        }),
        request<JellyfinItemsResponse>('GET', '/Shows/NextUp', {
          query: { UserId: state.userId, Limit: 12 },
        }),
        request<RawMediaItemInput[] | JellyfinItemsResponse>(
          'GET',
          `/Users/${userIdEnc}/Items/Latest`,
          { query: { Limit: 16 } },
        ),
      ]);

      const latest = Array.isArray(latestData)
        ? latestData.map(normalizeMediaItem)
        : (latestData?.Items || []).map(normalizeMediaItem);
      const continueWatching = (resumeData?.Items || []).map(normalizeMediaItem);
      const nextUp = (nextUpData?.Items || []).map(normalizeMediaItem);

      return {
        hero: continueWatching[0] ?? latest[0] ?? null,
        continueWatching,
        nextUp,
        rails: [
          { id: 'jf-resume', title: 'Continue Watching', items: continueWatching },
          { id: 'jf-nextup', title: 'Next Up', items: nextUp },
          { id: 'jf-latest', title: 'Recently Added', items: latest },
        ].filter((r) => r.items.length > 0),
      };
    },
    async browse({
      libraryId,
      genre,
      sort = 'SortName',
      page = 1,
      pageSize = 24,
    }: {
      libraryId?: string;
      genre?: string;
      sort?: string;
      page?: number;
      pageSize?: number;
    } = {}) {
      const data = await request<JellyfinItemsResponse>('GET', `/Users/${uid()}/Items`, {
        query: {
          ParentId: libraryId,
          Genres: genre,
          SortBy: sort,
          Recursive: true,
          StartIndex: (page - 1) * pageSize,
          Limit: pageSize,
        },
      });
      return {
        items: (data.Items || []).map(normalizeMediaItem),
        total: data.TotalRecordCount ?? (data.Items || []).length,
      };
    },
    async getItemDetails(itemId: string) {
      const data = await request<RawMediaItemInput>(
        'GET',
        `/Users/${uid()}/Items/${encodeURIComponent(itemId)}`,
      );
      return normalizeMediaItem(data);
    },
    async getSeasons(seriesId: string) {
      const data = await request<JellyfinItemsResponse>(
        'GET',
        `/Shows/${encodeURIComponent(seriesId)}/Seasons`,
        { query: { UserId: state.userId } },
      );
      return (data.Items || []).map(normalizeMediaItem);
    },
    async getEpisodes(seriesId: string, seasonId?: string) {
      const data = await request<JellyfinItemsResponse>(
        'GET',
        `/Shows/${encodeURIComponent(seriesId)}/Episodes`,
        { query: { UserId: state.userId, SeasonId: seasonId } },
      );
      return (data.Items || []).map(normalizeMediaItem);
    },
    async getSimilar(itemId: string) {
      const data = await request<JellyfinItemsResponse>(
        'GET',
        `/Items/${encodeURIComponent(itemId)}/Similar`,
        { query: { UserId: state.userId, Limit: 12 } },
      );
      return (data.Items || []).map(normalizeMediaItem);
    },
    async search(query: string) {
      const data = await request<{ SearchHints?: JellyfinSearchHint[] }>('GET', '/Search/Hints', {
        query: { SearchTerm: query, UserId: state.userId, Limit: 24 },
      });
      return (data.SearchHints || []).map((h) =>
        normalizeMediaItem({
          id: h.Id || h.ItemId,
          title: h.Name,
          kind: h.Type,
          year: h.ProductionYear,
        }),
      );
    },
  };
}
