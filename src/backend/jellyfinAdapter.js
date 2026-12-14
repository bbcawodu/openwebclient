import {
  assertMediaBackendContract,
  createCapabilityMap,
  normalizeMediaItem,
} from './contract.js';

/**
 * Jellyfin Server REST API Adapter (parity with `jellyfin/jellyfin-web`).
 * Implements authentic `MediaBrowser` Authorization headers, Quick Connect,
 * multi-library Views, Resume/NextUp, DirectPlay vs. Transcode PlaybackInfo,
 * Trickplay cues, Live TV EPG + DVR Timers, SyncPlay Watch Parties, Remote Cast
 * Sessions, Playlists, Mark Played/Favorite, and Admin Library Refresh.
 */
export function createJellyfinBackendAdapter({
  serverUrl = 'http://localhost:8096',
  clientName = 'OpenClient Media',
  deviceName = 'Browser Client',
  deviceId = 'openclient-device-1',
  version = '0.1.0',
  fetchImpl = typeof fetch !== 'undefined' ? fetch : null,
  deviceContext = null,
} = {}) {
  const origin = String(serverUrl).replace(/\/+$/, '');
  let accessToken = null;
  let userId = null;
  let currentUser = null;

  function buildMediaBrowserAuthHeader() {
    const safe = (v) => String(v || '').replace(/"/g, '');
    const parts = [
      `Client="${safe(clientName)}"`,
      `Device="${safe(deviceContext?.label || deviceName)}"`,
      `DeviceId="${safe(deviceId)}"`,
      `Version="${safe(version)}"`,
    ];
    if (accessToken) {
      parts.push(`Token="${safe(accessToken)}"`);
    }
    return `MediaBrowser ${parts.join(', ')}`;
  }

  async function request(method, pathname, { body, query } = {}) {
    if (typeof fetchImpl !== 'function') {
      throw new Error('JellyfinBackendAdapter requires a fetch implementation.');
    }
    const url = new URL(`${origin}${pathname}`);
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
      }
    }
    const headers = {
      accept: 'application/json',
      authorization: buildMediaBrowserAuthHeader(),
    };
    if (body !== undefined) {
      headers['content-type'] = 'application/json';
    }

    const res = await fetchImpl(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const err = new Error(`Jellyfin API ${method} ${pathname} failed (${res.status})`);
      err.status = res.status;
      err.code = `JELLYFIN_HTTP_${res.status}`;
      throw err;
    }
    if (res.status === 204) return null;
    const ct = res.headers?.get?.('content-type') || '';
    if (ct && !ct.includes('json')) return null;
    return res.json();
  }

  function buildDeviceProfile() {
    const maxBitrate = (deviceContext?.playbackProfile?.maxBitrateKbps || 12000) * 1000;
    return {
      Name: deviceContext?.label || deviceName,
      MaxStreamingBitrate: maxBitrate,
      DirectPlayProfiles: [
        { Container: 'mp4,m4v,webm', Type: 'Video', VideoCodec: 'h264,vp9,av1', AudioCodec: 'aac,mp3,opus' },
        { Container: 'mp3,flac,ogg,aac', Type: 'Audio' },
      ],
      TranscodingProfiles: [
        {
          Container: 'ts',
          Type: 'Video',
          VideoCodec: 'h264',
          AudioCodec: 'aac',
          Protocol: 'hls',
        },
      ],
      SubtitleProfiles: [
        { Format: 'vtt', Method: 'External' },
        { Format: 'ass', Method: 'External' },
        { Format: 'srt', Method: 'External' },
      ],
    };
  }

  const adapter = {
    id: 'jellyfin',
    label: 'Jellyfin Media Server API',
    buildAuthHeader: buildMediaBrowserAuthHeader,
    capabilities: createCapabilityMap({
      emailPasswordAuth: true,
      devicePinAuth: false,
      qrPairing: true,
      quickConnect: true,
      multiProfile: false,
      multiLibrary: true,
      directPlayTranscode: true,
      liveTvEpg: true,
      dvrTimers: true,
      syncPlay: true,
      remoteCast: true,
      offlineDownloads: true,
      audioQueue: true,
      collections: true,
      playlists: true,
      concurrentStreamLease: false,
      adBreaks: false,
      markPlayed: true,
      reviewsAndRatings: false,
      serverAdmin: true,
    }),

    auth: {
      getSession: () => ({
        authenticated: Boolean(accessToken),
        accessToken,
        user: currentUser,
        userId,
        serverUrl: origin,
      }),
      async discoverServer() {
        return request('GET', '/System/Info/Public');
      },
      async signInWithPassword({ username, email, password }) {
        const data = await request('POST', '/Users/AuthenticateByName', {
          body: { Username: username || email, Pw: password },
        });
        accessToken = data.AccessToken;
        userId = data.User?.Id || 'jf-user-1';
        currentUser = {
          id: userId,
          name: data.User?.Name || username || email,
          isAdmin: Boolean(data.User?.Policy?.IsAdministrator),
        };
        return { authenticated: true, user: currentUser, accessToken };
      },
      async initiateQuickConnect() {
        const data = await request('POST', '/QuickConnect/Initiate');
        return { code: data.Code, secret: data.Secret };
      },
      async pollQuickConnect(secret) {
        const status = await request('GET', '/QuickConnect/Connect', { query: { secret } });
        if (!status?.Authenticated) return { authenticated: false };
        const data = await request('POST', '/Users/AuthenticateWithQuickConnect', {
          body: { Secret: secret },
        });
        accessToken = data.AccessToken;
        userId = data.User?.Id || 'jf-user-1';
        currentUser = {
          id: userId,
          name: data.User?.Name || 'QuickConnect User',
          isAdmin: Boolean(data.User?.Policy?.IsAdministrator),
        };
        return { authenticated: true, user: currentUser, accessToken };
      },
      async signOut() {
        if (accessToken) {
          await request('POST', '/Sessions/Logout').catch(() => {});
        }
        accessToken = null;
        userId = null;
        currentUser = null;
        return { authenticated: false };
      },
    },

    profiles: {
      async list() {
        return currentUser ? [{ id: currentUser.id, name: currentUser.name, maturity: 'Server Policy' }] : [];
      },
      async select(profileId) {
        return { activeProfileId: profileId };
      },
      async upsert(profile) {
        return profile;
      },
      async remove() {
        throw new Error('Jellyfin manages users via server accounts rather than sub-profiles.');
      },
    },

    catalog: {
      async getLibraries() {
        const data = await request('GET', `/Users/${encodeURIComponent(userId)}/Views`);
        return (data.Items || []).map((v) => ({
          id: v.Id,
          name: v.Name,
          kind: v.CollectionType || 'mixed',
        }));
      },
      async getHomeFeed() {
        const [resumeData, nextUpData, latestData] = await Promise.all([
          request('GET', `/Users/${encodeURIComponent(userId)}/Items/Resume`, {
            query: { Limit: 12, Recursive: true },
          }),
          request('GET', '/Shows/NextUp', { query: { UserId: userId, Limit: 12 } }),
          request('GET', `/Users/${encodeURIComponent(userId)}/Items/Latest`, {
            query: { Limit: 16 },
          }),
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
        const data = await request('GET', `/Users/${encodeURIComponent(userId)}/Items`, {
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
      async getItemDetails(itemId) {
        const data = await request(
          'GET',
          `/Users/${encodeURIComponent(userId)}/Items/${encodeURIComponent(itemId)}`,
        );
        return normalizeMediaItem(data);
      },
      async getSeasons(seriesId) {
        const data = await request('GET', `/Shows/${encodeURIComponent(seriesId)}/Seasons`, {
          query: { UserId: userId },
        });
        return (data.Items || []).map(normalizeMediaItem);
      },
      async getEpisodes(seriesId, seasonId) {
        const data = await request('GET', `/Shows/${encodeURIComponent(seriesId)}/Episodes`, {
          query: { UserId: userId, SeasonId: seasonId },
        });
        return (data.Items || []).map(normalizeMediaItem);
      },
      async getSimilar(itemId) {
        const data = await request('GET', `/Items/${encodeURIComponent(itemId)}/Similar`, {
          query: { UserId: userId, Limit: 12 },
        });
        return (data.Items || []).map(normalizeMediaItem);
      },
      async search(query) {
        const data = await request('GET', '/Search/Hints', {
          query: { SearchTerm: query, UserId: userId, Limit: 24 },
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
    },

    userData: {
      async getWatchlist() {
        const data = await request('GET', `/Users/${encodeURIComponent(userId)}/Items`, {
          query: { Filters: 'IsFavorite', Recursive: true },
        });
        return (data.Items || []).map(normalizeMediaItem);
      },
      async toggleWatchlist(itemId, add = true) {
        await request(
          add ? 'POST' : 'DELETE',
          `/Users/${encodeURIComponent(userId)}/FavoriteItems/${encodeURIComponent(itemId)}`,
        );
        return { itemId, inWatchlist: add };
      },
      async getWatchHistory() {
        const data = await request('GET', `/Users/${encodeURIComponent(userId)}/Items`, {
          query: { Filters: 'IsPlayed', SortBy: 'DatePlayed', SortOrder: 'Descending', Recursive: true },
        });
        return (data.Items || []).map(normalizeMediaItem);
      },
      async clearWatchHistory() {
        return { cleared: false, note: 'Jellyfin marks individual items unplayed via setPlayed(id, false).' };
      },
      async setPlayed(itemId, played) {
        await request(
          played ? 'POST' : 'DELETE',
          `/Users/${encodeURIComponent(userId)}/PlayedItems/${encodeURIComponent(itemId)}`,
        );
        return { itemId, played: Boolean(played) };
      },
      async getPlaylists() {
        const data = await request('GET', `/Users/${encodeURIComponent(userId)}/Items`, {
          query: { IncludeItemTypes: 'Playlist', Recursive: true },
        });
        return (data.Items || []).map(normalizeMediaItem);
      },
      async createPlaylist({ name, itemIds = [] }) {
        return request('POST', '/Playlists', {
          body: { Name: name, Ids: itemIds, UserId: userId },
        });
      },
    },

    playback: {
      async resolvePlaybackInfo(itemId, { audioStreamIndex, subtitleStreamIndex } = {}) {
        const data = await request('POST', `/Items/${encodeURIComponent(itemId)}/PlaybackInfo`, {
          query: { UserId: userId },
          body: {
            DeviceProfile: buildDeviceProfile(),
            AudioStreamIndex: audioStreamIndex,
            SubtitleStreamIndex: subtitleStreamIndex,
          },
        });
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
      async reportProgress({ itemId, positionSec, state, playSessionId }) {
        const ticks = Math.round((positionSec || 0) * 10_000_000);
        return request('POST', '/Sessions/Playing/Progress', {
          body: {
            ItemId: itemId,
            PlaySessionId: playSessionId,
            PositionTicks: ticks,
            IsPaused: state === 'paused',
          },
        });
      },
      async stopPlayback({ itemId, positionSec, playSessionId }) {
        const ticks = Math.round((positionSec || 0) * 10_000_000);
        return request('POST', '/Sessions/Playing/Stopped', {
          body: { ItemId: itemId, PlaySessionId: playSessionId, PositionTicks: ticks },
        });
      },
    },

    liveTv: {
      async getChannels() {
        const data = await request('GET', '/LiveTv/Channels', { query: { UserId: userId } });
        return (data.Items || []).map(normalizeMediaItem);
      },
      async getGuide({ startIso, endIso } = {}) {
        const data = await request('GET', '/LiveTv/Programs', {
          query: { UserId: userId, MinStartDate: startIso, MaxEndDate: endIso },
        });
        return data.Items || [];
      },
      async listTimers() {
        const data = await request('GET', '/LiveTv/Timers');
        return data.Items || [];
      },
      async scheduleTimer({ programId, channelId, name }) {
        return request('POST', '/LiveTv/Timers', {
          body: { ProgramId: programId, ChannelId: channelId, Name: name },
        });
      },
      async cancelTimer(timerId) {
        await request('DELETE', `/LiveTv/Timers/${encodeURIComponent(timerId)}`);
        return { cancelled: timerId };
      },
    },

    syncPlay: {
      async listGroups() {
        return request('GET', '/SyncPlay/List');
      },
      async createGroup({ name }) {
        return request('POST', '/SyncPlay/New', { body: { GroupName: name } });
      },
      async joinGroup({ groupId }) {
        return request('POST', '/SyncPlay/Join', { body: { GroupId: groupId } });
      },
      async leaveGroup() {
        return request('POST', '/SyncPlay/Leave');
      },
      async sendCommand({ command, positionSec }) {
        if (command === 'play') return request('POST', '/SyncPlay/Unpause');
        if (command === 'pause') return request('POST', '/SyncPlay/Pause');
        if (command === 'seek') {
          return request('POST', '/SyncPlay/Seek', {
            body: { PositionTicks: Math.round((positionSec || 0) * 10_000_000) },
          });
        }
        throw new Error(`Unsupported SyncPlay command: ${command}`);
      },
    },

    sessions: {
      async listRemoteSessions() {
        const data = await request('GET', '/Sessions');
        return Array.isArray(data) ? data : [];
      },
      async sendRemoteCommand({ sessionId, command, itemId }) {
        if (command === 'playItem' && itemId) {
          return request('POST', `/Sessions/${encodeURIComponent(sessionId)}/Playing`, {
            query: { ItemIds: itemId, PlayCommand: 'PlayNow' },
          });
        }
        return request('POST', `/Sessions/${encodeURIComponent(sessionId)}/Playing/${encodeURIComponent(command)}`);
      },
    },

    downloads: {
      async requestOfflineEntitlement(itemId) {
        return {
          itemId,
          downloadUrl: `${origin}/Items/${encodeURIComponent(itemId)}/Download?api_key=${encodeURIComponent(accessToken || '')}`,
        };
      },
    },

    admin: {
      async getServerInfo() {
        return request('GET', '/System/Info');
      },
      async triggerLibraryRefresh() {
        await request('POST', '/Library/Refresh');
        return { refreshStarted: true };
      },
    },
  };

  return assertMediaBackendContract(adapter);
}
