import { normalizeMediaItem } from '../contract.js';

export function createJellyfinUserDataAndPlayback({
  request,
  state,
  origin,
  buildDeviceProfile,
}) {
  const userData = {
    async getWatchlist() {
      const data = await request(
        'GET',
        `/Users/${encodeURIComponent(state.userId)}/Items`,
        { query: { Filters: 'IsFavorite', Recursive: true } },
      );
      return (data.Items || []).map(normalizeMediaItem);
    },
    async toggleWatchlist(itemId, add = true) {
      await request(
        add ? 'POST' : 'DELETE',
        `/Users/${encodeURIComponent(state.userId)}/FavoriteItems/${encodeURIComponent(itemId)}`,
      );
      return { itemId, inWatchlist: add };
    },
    async getWatchHistory() {
      const data = await request(
        'GET',
        `/Users/${encodeURIComponent(state.userId)}/Items`,
        {
          query: {
            Filters: 'IsPlayed',
            SortBy: 'DatePlayed',
            SortOrder: 'Descending',
            Recursive: true,
          },
        },
      );
      return (data.Items || []).map(normalizeMediaItem);
    },
    async clearWatchHistory() {
      return {
        cleared: false,
        note: 'Jellyfin marks individual items unplayed via setPlayed(id, false).',
      };
    },
    async setPlayed(itemId, played) {
      await request(
        played ? 'POST' : 'DELETE',
        `/Users/${encodeURIComponent(state.userId)}/PlayedItems/${encodeURIComponent(itemId)}`,
      );
      return { itemId, played: Boolean(played) };
    },
    async getPlaylists() {
      const data = await request(
        'GET',
        `/Users/${encodeURIComponent(state.userId)}/Items`,
        { query: { IncludeItemTypes: 'Playlist', Recursive: true } },
      );
      return (data.Items || []).map(normalizeMediaItem);
    },
    async createPlaylist({ name, itemIds = [] }) {
      return request('POST', '/Playlists', {
        body: { Name: name, Ids: itemIds, UserId: state.userId },
      });
    },
  };

  const playback = {
    async resolvePlaybackInfo(itemId, { audioStreamIndex, subtitleStreamIndex } = {}) {
      const data = await request(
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
      const source = (data.MediaSources || [])[0] || {};
      const playMethod = source.SupportsDirectPlay
        ? 'DirectPlay'
        : source.SupportsDirectStream
          ? 'DirectStream'
          : 'Transcode';
      const streamUrl =
        playMethod === 'Transcode' && source.TranscodingUrl
          ? `${origin}${source.TranscodingUrl}`
          : `${origin}/Videos/${encodeURIComponent(itemId)}/stream?Static=true&MediaSourceId=${encodeURIComponent(source.Id || itemId)}`;

      const streams = Array.isArray(source.MediaStreams) ? source.MediaStreams : [];
      return {
        itemId,
        mediaSourceId: source.Id || itemId,
        playSessionId: data.PlaySessionId || null,
        streamUrl,
        format: playMethod === 'Transcode' ? 'hls' : 'direct',
        playMethod,
        audioTracks: streams
          .filter((s) => s.Type === 'Audio')
          .map((s) => s.Language || s.DisplayTitle || `audio-${s.Index}`),
        subtitleTracks: [
          'off',
          ...streams
            .filter((s) => s.Type === 'Subtitle')
            .map((s) => s.Language || s.DisplayTitle || `sub-${s.Index}`),
        ],
        skipSegments: [],
        trickplayCues: [],
        adBreaks: [],
      };
    },
    async reportProgress({ itemId, positionSec, state: playState, playSessionId }) {
      const ticks = Math.round((positionSec || 0) * 10_000_000);
      return request('POST', '/Sessions/Playing/Progress', {
        body: {
          ItemId: itemId,
          PlaySessionId: playSessionId,
          PositionTicks: ticks,
          IsPaused: playState === 'paused',
        },
      });
    },
    async stopPlayback({ itemId, positionSec, playSessionId }) {
      const ticks = Math.round((positionSec || 0) * 10_000_000);
      return request('POST', '/Sessions/Playing/Stopped', {
        body: { ItemId: itemId, PlaySessionId: playSessionId, PositionTicks: ticks },
      });
    },
  };

  return { userData, playback };
}
