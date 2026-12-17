import { normalizeMediaItem, type RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import type { HomeFeedResult, JsonHttpRequest, MediaItem } from '@openwebclient/backend-contract/types';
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
  PrimaryImageTag?: string;
}

/** Attaches real Jellyfin Primary/Backdrop artwork URLs, episode numbering, and watched progress. */
export function enrichJellyfinItem(origin: string, raw: RawMediaItemInput): MediaItem {
  const base = normalizeMediaItem(raw);
  const rawRec = raw as Record<string, unknown>;
  const id = String(rawRec['Id'] ?? raw.id ?? base.id);
  const imageTags = (rawRec['ImageTags'] as Record<string, string> | undefined) ?? {};
  const backdropTags = Array.isArray(rawRec['BackdropImageTags'])
    ? (rawRec['BackdropImageTags'] as string[])
    : [];
  const userData = (rawRec['UserData'] as Record<string, unknown> | undefined) ?? {};

  const primaryTag = imageTags['Primary'] ?? (rawRec['PrimaryImageTag'] as string | undefined);
  const backdropTag = backdropTags[0];
  const seriesId = typeof rawRec['SeriesId'] === 'string' ? rawRec['SeriesId'] : null;

  const posterUrl = origin && id && (primaryTag || !base.posterUrl)
    ? `${origin}/Items/${encodeURIComponent(id)}/Images/Primary?fillWidth=480&quality=90${primaryTag ? `&tag=${encodeURIComponent(primaryTag)}` : ''}`
    : base.posterUrl;

  const backdropOwner = backdropTag ? id : seriesId;
  const backdropUrl = origin && backdropOwner
    ? `${origin}/Items/${encodeURIComponent(backdropOwner)}/Images/Backdrop/0?fillWidth=1280&quality=88${backdropTag ? `&tag=${encodeURIComponent(backdropTag)}` : ''}`
    : base.backdropUrl;

  const runtimeTicks = typeof rawRec['RunTimeTicks'] === 'number' ? rawRec['RunTimeTicks'] : 0;
  const durationSec = runtimeTicks > 0 ? Math.round(runtimeTicks / 10_000_000) : base.durationSec;
  const progressPct = typeof userData['PlayedPercentage'] === 'number'
    ? Math.min(100, Math.max(0, Math.round(userData['PlayedPercentage'])))
    : 0;

  return {
    ...base,
    posterUrl,
    backdropUrl,
    durationSec,
    durationLabel: durationSec > 0 ? `${Math.max(1, Math.round(durationSec / 60))}m` : base.durationLabel,
    watched: Boolean(userData['Played']),
    progressPct,
    episodeNumber: typeof rawRec['IndexNumber'] === 'number' ? rawRec['IndexNumber'] : undefined,
    seasonNumber: typeof rawRec['ParentIndexNumber'] === 'number' ? rawRec['ParentIndexNumber'] : undefined,
  };
}

export function createJellyfinCatalog({
  request,
  state,
  origin = '',
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
  origin?: string;
}) {
  const uid = () => encodeURIComponent(state.userId ?? '');
  const mapItem = (raw: RawMediaItemInput) => enrichJellyfinItem(origin, raw);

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
        ? latestData.map(mapItem)
        : (latestData?.Items || []).map(mapItem);
      const continueWatching = (resumeData?.Items || []).map(mapItem);
      const nextUp = (nextUpData?.Items || []).map(mapItem);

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
        items: (data.Items || []).map(mapItem),
        total: data.TotalRecordCount ?? (data.Items || []).length,
      };
    },
    async getItemDetails(itemId: string) {
      const data = await request<RawMediaItemInput>(
        'GET',
        `/Users/${uid()}/Items/${encodeURIComponent(itemId)}`,
      );
      return mapItem(data);
    },
    async getSeasons(seriesId: string) {
      const data = await request<JellyfinItemsResponse>(
        'GET',
        `/Shows/${encodeURIComponent(seriesId)}/Seasons`,
        { query: { UserId: state.userId } },
      );
      return (data.Items || []).map(mapItem);
    },
    async getEpisodes(seriesId: string, seasonId?: string) {
      const data = await request<JellyfinItemsResponse>(
        'GET',
        `/Shows/${encodeURIComponent(seriesId)}/Episodes`,
        { query: { UserId: state.userId, SeasonId: seasonId } },
      );
      return (data.Items || []).map(mapItem);
    },
    async getSimilar(itemId: string) {
      const data = await request<JellyfinItemsResponse>(
        'GET',
        `/Items/${encodeURIComponent(itemId)}/Similar`,
        { query: { UserId: state.userId, Limit: 12 } },
      );
      return (data.Items || []).map(mapItem);
    },
    async search(query: string) {
      const data = await request<{ SearchHints?: JellyfinSearchHint[] }>('GET', '/Search/Hints', {
        query: { SearchTerm: query, UserId: state.userId, Limit: 24 },
      });
      return (data.SearchHints || []).map((h) =>
        mapItem({
          id: h.Id || h.ItemId,
          title: h.Name,
          kind: h.Type,
          year: h.ProductionYear,
          ...(h.PrimaryImageTag ? { ImageTags: { Primary: h.PrimaryImageTag } } : {}),
        } as RawMediaItemInput),
      );
    },
  };
}
