import { normalizeMediaItem } from '../contract.js';

export function createJellyfinCatalog({ request, state }) {
  return {
    async getLibraries() {
      const data = await request(
        'GET',
        `/Users/${encodeURIComponent(state.userId)}/Views`,
      );
      return (data.Items || []).map((v) => ({
        id: v.Id,
        name: v.Name,
        kind: v.CollectionType || 'mixed',
      }));
    },
    async getHomeFeed() {
      const uid = encodeURIComponent(state.userId);
      const [resumeData, nextUpData, latestData] = await Promise.all([
        request('GET', `/Users/${uid}/Items/Resume`, {
          query: { Limit: 12, Recursive: true },
        }),
        request('GET', '/Shows/NextUp', { query: { UserId: state.userId, Limit: 12 } }),
        request('GET', `/Users/${uid}/Items/Latest`, { query: { Limit: 16 } }),
      ]);
      const latest = Array.isArray(latestData)
        ? latestData.map(normalizeMediaItem)
        : (latestData?.Items || []).map(normalizeMediaItem);
      const continueWatching = (resumeData?.Items || []).map(normalizeMediaItem);
      const nextUp = (nextUpData?.Items || []).map(normalizeMediaItem);
      return {
        hero: continueWatching[0] || latest[0] || null,
        continueWatching,
        nextUp,
        rails: [
          { id: 'jf-resume', title: 'Continue Watching', items: continueWatching },
          { id: 'jf-nextup', title: 'Next Up', items: nextUp },
          { id: 'jf-latest', title: 'Recently Added', items: latest },
        ].filter((r) => r.items.length > 0),
      };
    },
    async browse({ libraryId, genre, sort = 'SortName', page = 1, pageSize = 24 } = {}) {
      const data = await request(
        'GET',
        `/Users/${encodeURIComponent(state.userId)}/Items`,
        {
          query: {
            ParentId: libraryId,
            Genres: genre,
            SortBy: sort,
            Recursive: true,
            StartIndex: (page - 1) * pageSize,
            Limit: pageSize,
          },
        },
      );
      return {
        items: (data.Items || []).map(normalizeMediaItem),
        total: data.TotalRecordCount ?? (data.Items || []).length,
      };
    },
    async getItemDetails(itemId) {
      const data = await request(
        'GET',
        `/Users/${encodeURIComponent(state.userId)}/Items/${encodeURIComponent(itemId)}`,
      );
      return normalizeMediaItem(data);
    },
    async getSeasons(seriesId) {
      const data = await request(
        'GET',
        `/Shows/${encodeURIComponent(seriesId)}/Seasons`,
        { query: { UserId: state.userId } },
      );
      return (data.Items || []).map(normalizeMediaItem);
    },
    async getEpisodes(seriesId, seasonId) {
      const data = await request(
        'GET',
        `/Shows/${encodeURIComponent(seriesId)}/Episodes`,
        { query: { UserId: state.userId, SeasonId: seasonId } },
      );
      return (data.Items || []).map(normalizeMediaItem);
    },
    async getSimilar(itemId) {
      const data = await request(
        'GET',
        `/Items/${encodeURIComponent(itemId)}/Similar`,
        { query: { UserId: state.userId, Limit: 12 } },
      );
      return (data.Items || []).map(normalizeMediaItem);
    },
    async search(query) {
      const data = await request('GET', '/Search/Hints', {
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
