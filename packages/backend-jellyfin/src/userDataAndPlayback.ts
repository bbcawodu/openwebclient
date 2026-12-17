import { type RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import type { JsonHttpRequest, PlaybackInfoResult } from '@openwebclient/backend-contract/types';
import type { JellyfinAdapterState } from './authAndProfiles.ts';
import { enrichJellyfinItem } from './catalog.ts';
import {
  extractDirectPlayDiagnostics,
  extractJellyfinSubtitleAssets,
  fetchJellyfinSkipSegments,
  type JellyfinMediaSource,
} from './playbackMetadata.ts';

interface JellyfinPlaybackInfoResponse {
  MediaSources?: Array<JellyfinMediaSource>;
  PlaySessionId?: string;
}

export function createJellyfinUserDataAndPlayback({
  request,
  state,
  origin,
  buildDeviceProfile,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
  origin: string;
  buildDeviceProfile: () => Record<string, unknown>;
}) {
  const uid = () => encodeURIComponent(state.userId ?? '');
  const mapItem = (raw: RawMediaItemInput) => enrichJellyfinItem(origin, raw);

  const userData = {
    async getWatchlist() {
      const data = await request<{ Items?: RawMediaItemInput[] }>('GET', `/Users/${uid()}/Items`, {
        query: { Filters: 'IsFavorite', Recursive: true },
      });
      return (data.Items || []).map(mapItem);
    },
    async toggleWatchlist(itemId: string, add = true) {
      await request(
        add ? 'POST' : 'DELETE',
        `/Users/${uid()}/FavoriteItems/${encodeURIComponent(itemId)}`,
      );
      return { itemId, inWatchlist: add };
    },
    async getWatchHistory() {
      const data = await request<{ Items?: RawMediaItemInput[] }>('GET', `/Users/${uid()}/Items`, {
        query: {
          Filters: 'IsPlayed',
          SortBy: 'DatePlayed',
          SortOrder: 'Descending',
          Recursive: true,
        },
      });
      return (data.Items || []).map(mapItem);
    },
    async clearWatchHistory() {
      return {
        cleared: false,
        note: 'Jellyfin marks individual items unplayed via setPlayed(id, false).',
      };
    },
    async setPlayed(itemId: string, played: boolean) {
      await request(
        played ? 'POST' : 'DELETE',
        `/Users/${uid()}/PlayedItems/${encodeURIComponent(itemId)}`,
      );
      return { itemId, played: Boolean(played) };
    },
    async getPlaylists() {
      const data = await request<{ Items?: RawMediaItemInput[] }>('GET', `/Users/${uid()}/Items`, {
        query: { IncludeItemTypes: 'Playlist', Recursive: true },
      });
      return (data.Items || []).map(mapItem);
    },
    async createPlaylist({ name, itemIds = [] }: { name: string; itemIds?: string[] }) {
      return request('POST', '/Playlists', {
        body: { Name: name, Ids: itemIds, UserId: state.userId },
      });
    },
  };

  const playback = {
    async resolvePlaybackInfo(
      itemId: string,
      { audioStreamIndex, subtitleStreamIndex }: { audioStreamIndex?: number; subtitleStreamIndex?: number; lowMemoryMode?: boolean } = {},
    ): Promise<PlaybackInfoResult> {
      const data = await request<JellyfinPlaybackInfoResponse>(
        'POST',
        `/Items/${encodeURIComponent(itemId)}/PlaybackInfo`,
        {
          query: { UserId: state.userId },
          body: {
            DeviceProfile: buildDeviceProfile(),
            AudioStreamIndex: audioStreamIndex,
            SubtitleStreamIndex: subtitleStreamIndex,
          },
        },
      );

      const source = data.MediaSources?.[0] ?? {};
      const streams = Array.isArray(source.MediaStreams) ? source.MediaStreams : [];
      const mediaSourceId = source.Id || itemId;
      const diagnostics = extractDirectPlayDiagnostics(source, streams);

      const subtitleAssets = extractJellyfinSubtitleAssets(
        origin,
        itemId,
        mediaSourceId,
        streams,
        subtitleStreamIndex,
      );

      const skipSegments = await fetchJellyfinSkipSegments(request, itemId);
      const apiKeyParam = state.accessToken ? `&api_key=${encodeURIComponent(state.accessToken)}` : '';
      const streamUrl =
        diagnostics.playMethod === 'Transcode' && source.TranscodingUrl
          ? `${origin}${source.TranscodingUrl}`
          : `${origin}/Videos/${encodeURIComponent(itemId)}/stream?Static=true&MediaSourceId=${encodeURIComponent(mediaSourceId)}${apiKeyParam}`;

      return {
        itemId,
        mediaSourceId,
        playSessionId: data.PlaySessionId || null,
        streamUrl,
        format: diagnostics.playMethod === 'Transcode' ? 'hls' : 'direct',
        playMethod: diagnostics.playMethod,
        transcodeReasons: diagnostics.transcodeReasons,
        container: diagnostics.container,
        videoCodec: diagnostics.videoCodec,
        audioCodec: diagnostics.audioCodec,
        assSubtitleUrl: subtitleAssets.assSubtitleUrl,
        fontAttachmentUrls: subtitleAssets.fontAttachmentUrls,
        audioTracks: streams
          .filter((s) => s.Type === 'Audio')
          .map((s) => s.Language || s.DisplayTitle || `audio-${String(s.Index ?? 0)}`),
        subtitleTracks: [
          'off',
          ...streams
            .filter((s) => s.Type === 'Subtitle')
            .map((s) => s.Language || s.DisplayTitle || `sub-${String(s.Index ?? 0)}`),
        ],
        skipSegments,
        trickplayCues: [],
        adBreaks: [],
      };
    },
    async getMediaSegments(itemId: string) {
      return fetchJellyfinSkipSegments(request, itemId);
    },
    async reportProgress({ itemId, positionSec, state: playState, playSessionId }: { itemId: string; positionSec?: number; state?: string; playSessionId?: string | null }) {
      return request('POST', '/Sessions/Playing/Progress', {
        body: { ItemId: itemId, PlaySessionId: playSessionId, PositionTicks: Math.round((positionSec || 0) * 10_000_000), IsPaused: playState === 'paused' },
      });
    },
    async stopPlayback({ itemId, positionSec, playSessionId }: { itemId: string; positionSec?: number; playSessionId?: string | null }) {
      return request('POST', '/Sessions/Playing/Stopped', {
        body: { ItemId: itemId, PlaySessionId: playSessionId, PositionTicks: Math.round((positionSec || 0) * 10_000_000) },
      });
    },
  };

  return { userData, playback };
}
