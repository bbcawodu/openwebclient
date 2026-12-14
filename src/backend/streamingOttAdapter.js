import {
  assertMediaBackendContract,
  createCapabilityMap,
  normalizeMediaItem,
} from './contract.js';

/**
 * Clean-room Streaming OTT / SVOD Backend Adapter (production multi-client OTT parity).
 * Supports OAuth2/PIN/QR auth, multi-profile management, home/browse/series/episodes/search,
 * watchlist/history/ratings, adaptive playback + DRM + skip segments + ad breaks +
 * concurrent stream heartbeats, live linear channels, and offline download entitlements.
 */
export function createStreamingOttBackendAdapter({
  baseUrl = 'https://api.ott.example.com',
  clientId = 'openclient-web',
  fetchImpl = typeof fetch !== 'undefined' ? fetch : null,
  deviceContext = null,
} = {}) {
  const origin = String(baseUrl).replace(/\/+$/, '');
  let accessToken = null;
  let refreshToken = null;
  let activeProfileId = null;
  let currentUser = null;

  async function request(method, pathname, { body, query, auth = true } = {}) {
    if (typeof fetchImpl !== 'function') {
      throw new Error('StreamingOttBackendAdapter requires a fetch implementation.');
    }
    const url = new URL(`${origin}${pathname}`);
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
      }
    }
    const headers = {
      accept: 'application/json',
      'x-client-id': clientId,
      'x-device-target': deviceContext?.targetId ?? 'desktop-web',
    };
    if (auth && accessToken) {
      headers.authorization = `Bearer ${accessToken}`;
    }
    if (activeProfileId) {
      headers['x-profile-id'] = activeProfileId;
    }
    if (body !== undefined) {
      headers['content-type'] = 'application/json';
    }

    const res = await fetchImpl(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const err = new Error(`OTT API ${method} ${pathname} failed (${res.status})`);
      err.status = res.status;
      err.code = `OTT_HTTP_${res.status}`;
      throw err;
    }
    if (res.status === 204) return null;
    return res.json();
  }

  const adapter = {
    id: 'streaming-ott',
    label: 'Streaming OTT / SVOD Backend API',
    capabilities: createCapabilityMap({
      emailPasswordAuth: true,
      devicePinAuth: true,
      qrPairing: true,
      quickConnect: false,
      multiProfile: true,
      multiLibrary: false,
      directPlayTranscode: false,
      liveTvEpg: true,
      dvrTimers: false,
      syncPlay: false,
      remoteCast: false,
      offlineDownloads: true,
      audioQueue: false,
      collections: true,
      playlists: true,
      concurrentStreamLease: true,
      adBreaks: true,
      markPlayed: true,
      reviewsAndRatings: true,
      serverAdmin: false,
    }),

    auth: {
      getSession: () => ({
        authenticated: Boolean(accessToken),
        accessToken,
        user: currentUser,
        activeProfileId,
      }),
      async signInWithPassword({ email, password }) {
        const data = await request('POST', '/auth/v1/token', {
          auth: false,
          body: { grant_type: 'password', username: email, password },
        });
        accessToken = data.access_token;
        refreshToken = data.refresh_token ?? null;
        currentUser = {
          id: data.account_id || 'acct-1',
          email,
          plan: data.subscription_tier || 'premium',
          isAdmin: false,
        };
        return { authenticated: true, user: currentUser, accessToken };
      },
      async initiateDeviceCode() {
        const data = await request('POST', '/auth/v1/device/code', { auth: false });
        return {
          code: data.user_code,
          deviceCode: data.device_code,
          verificationUrl: data.verification_uri,
          expiresInSec: data.expires_in ?? 600,
        };
      },
      async pollDeviceCode(deviceCode) {
        const data = await request('POST', '/auth/v1/token', {
          auth: false,
          body: { grant_type: 'device_code', device_code: deviceCode },
        });
        accessToken = data.access_token;
        refreshToken = data.refresh_token ?? null;
        currentUser = {
          id: data.account_id || 'acct-1',
          plan: data.subscription_tier || 'premium',
          isAdmin: false,
        };
        return { authenticated: true, user: currentUser, accessToken };
      },
      async refreshSession() {
        const data = await request('POST', '/auth/v1/token', {
          auth: false,
          body: { grant_type: 'refresh_token', refresh_token: refreshToken },
        });
        accessToken = data.access_token;
        return { authenticated: true, accessToken };
      },
      async signOut() {
        if (accessToken) {
          await request('POST', '/auth/v1/revoke', { body: { token: accessToken } }).catch(() => {});
        }
        accessToken = null;
        refreshToken = null;
        activeProfileId = null;
        currentUser = null;
        return { authenticated: false };
      },
    },

    profiles: {
      async list() {
        const data = await request('GET', '/accounts/v1/me/multiprofiles');
        return Array.isArray(data?.profiles) ? data.profiles : [];
      },
      async select(profileId) {
        activeProfileId = profileId;
        await request('POST', `/accounts/v1/me/multiprofiles/${encodeURIComponent(profileId)}/activate`);
        return { activeProfileId };
      },
      async upsert(profile) {
        if (profile.id) {
          return request('PATCH', `/accounts/v1/me/multiprofiles/${encodeURIComponent(profile.id)}`, {
            body: profile,
          });
        }
        return request('POST', '/accounts/v1/me/multiprofiles', { body: profile });
      },
      async remove(profileId) {
        await request('DELETE', `/accounts/v1/me/multiprofiles/${encodeURIComponent(profileId)}`);
        return { removed: profileId };
      },
    },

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
          query: { category: libraryId, genre, sort_by: sort, start: (page - 1) * pageSize, n: pageSize },
        });
        return {
          items: (data.items || []).map(normalizeMediaItem),
          total: data.total ?? (data.items || []).length,
        };
      },
      async getItemDetails(itemId) {
        const data = await request('GET', `/content/v2/cms/objects/${encodeURIComponent(itemId)}`);
        return normalizeMediaItem(data);
      },
      async getSeasons(seriesId) {
        const data = await request('GET', `/content/v2/cms/series/${encodeURIComponent(seriesId)}/seasons`);
        return data.items || [];
      },
      async getEpisodes(seasonId) {
        const data = await request('GET', `/content/v2/cms/seasons/${encodeURIComponent(seasonId)}/episodes`);
        return (data.items || []).map(normalizeMediaItem);
      },
      async getSimilar(itemId) {
        const data = await request('GET', `/content/v2/discover/similar_to/${encodeURIComponent(itemId)}`);
        return (data.items || []).map(normalizeMediaItem);
      },
      async search(query) {
        const data = await request('GET', '/content/v2/discover/search', { query: { q: query } });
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
          await request('POST', '/content/v2/discover/watchlist', { body: { content_id: itemId } });
        } else {
          await request('DELETE', `/content/v2/discover/watchlist/${encodeURIComponent(itemId)}`);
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
        await request('POST', `/content/v2/discover/playheads/${encodeURIComponent(itemId)}`, {
          body: { fully_watched: Boolean(played) },
        });
        return { itemId, played: Boolean(played) };
      },
      async rateItem(itemId, rating) {
        await request('PUT', `/content-reviews/v2/user/rating/${encodeURIComponent(itemId)}`, {
          body: { rating },
        });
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

    playback: {
      async resolvePlaybackInfo(itemId, { preferredAudio = 'en-US', preferredSubtitle = 'off' } = {}) {
        const data = await request('GET', `/playback/v2/${encodeURIComponent(itemId)}/play`, {
          query: {
            audio: preferredAudio,
            subtitle: preferredSubtitle,
            max_bitrate: deviceContext?.playbackProfile?.maxBitrateKbps,
          },
        });
        return {
          itemId,
          streamUrl: data.url,
          format: data.format || 'dash',
          playMethod: 'DirectStream',
          sessionToken: data.token,
          drm: data.drm || null,
          audioTracks: data.audio_tracks || ['en-US', 'ja-JP'],
          subtitleTracks: data.subtitle_tracks || ['off', 'en-US', 'es-419'],
          skipSegments: data.skip_segments || [],
          trickplayCues: data.bif_cues || [],
          adBreaks: data.ad_breaks || [],
          maxConcurrentStreams: data.max_concurrent_streams ?? 4,
          activeStreams: data.active_streams ?? 1,
        };
      },
      async reportProgress({ itemId, positionSec, state, sessionToken }) {
        return request('POST', `/playback/v2/${encodeURIComponent(itemId)}/heartbeat`, {
          body: { playhead: positionSec, state, token: sessionToken },
        });
      },
      async stopPlayback({ itemId, positionSec, sessionToken }) {
        return request('DELETE', `/playback/v2/${encodeURIComponent(itemId)}/session`, {
          body: { playhead: positionSec, token: sessionToken },
        });
      },
    },

    liveTv: {
      async getChannels() {
        const data = await request('GET', '/content/v2/live/channels');
        return (data.items || []).map(normalizeMediaItem);
      },
      async getGuide({ startIso, endIso } = {}) {
        const data = await request('GET', '/content/v2/live/schedule', {
          query: { start: startIso, end: endIso },
        });
        return data.programs || [];
      },
      async listTimers() {
        return [];
      },
      async scheduleTimer() {
        throw new Error('DVR recording timers are not supported by this OTT backend.');
      },
    },

    syncPlay: {
      async listGroups() {
        return [];
      },
      async createGroup() {
        throw new Error('SyncPlay watch parties are not supported by this OTT backend.');
      },
      async joinGroup() {
        throw new Error('SyncPlay watch parties are not supported by this OTT backend.');
      },
      async leaveGroup() {
        return { left: true };
      },
      async sendCommand() {
        throw new Error('SyncPlay watch parties are not supported by this OTT backend.');
      },
    },

    sessions: {
      async listRemoteSessions() {
        return [];
      },
      async sendRemoteCommand() {
        throw new Error('Remote session casting is not supported by this OTT backend.');
      },
    },

    downloads: {
      async requestOfflineEntitlement(itemId) {
        return request('POST', `/offline/v1/downloads/${encodeURIComponent(itemId)}/entitlement`);
      },
    },

    admin: {
      async getServerInfo() {
        return { provider: 'streaming-ott', managedCloud: true };
      },
      async triggerLibraryRefresh() {
        throw new Error('Server library refresh is not supported by managed OTT backends.');
      },
    },
  };

  return assertMediaBackendContract(adapter);
}
