import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { FetchLike } from '@openwebclient/backend-contract/httpClient';
import {
  createInMemoryBackendAdapter,
  createJellyfinBackendAdapter,
  createPersistedStorage,
  createServerRegistry,
  createStreamingOttBackendAdapter,
} from '../../../../dist-lib/index.js';

interface RecordedCall {
  method: string;
  path: string;
  search: string;
  headers: Record<string, string>;
  body: Record<string, unknown> | undefined;
}

interface RecordedResponse {
  status?: number;
  payload?: unknown;
}

function createMemoryStorageDriver() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string): string | null => (map.has(k) ? (map.get(k) ?? null) : null),
    setItem: (k: string, v: string): void => { map.set(k, String(v)); },
    removeItem: (k: string): void => { map.delete(k); },
    key: (i: number): string | null => [...map.keys()][i] ?? null,
    get length(): number { return map.size; },
  };
}

function isRecordedResponse(value: unknown): value is RecordedResponse {
  return Boolean(value && typeof value === 'object' && ('status' in value || 'payload' in value));
}

function createRecordedFetch(responder: (call: RecordedCall) => unknown) {
  const calls: RecordedCall[] = [];
  const fetchImpl: FetchLike = async (url, init = {}) => {
    const parsed = new URL(url);
    const body = init.body ? (JSON.parse(init.body) as Record<string, unknown>) : undefined;
    const call: RecordedCall = {
      method: init.method || 'GET',
      path: parsed.pathname,
      search: parsed.search,
      headers: init.headers || {},
      body,
    };
    calls.push(call);
    const res = responder(call);
    const envelope = isRecordedResponse(res) ? res : undefined;
    const status = envelope?.status ?? 200;
    const payload = envelope && envelope.payload !== undefined ? envelope.payload : res ?? {};
    return {
      ok: status >= 200 && status < 300,
      status,
      statusText: status >= 200 && status < 300 ? 'OK' : 'Error',
      headers: { get: () => null },
      async text() {
        return typeof payload === 'string' ? payload : JSON.stringify(payload);
      },
      async json() {
        return payload;
      },
    };
  };
  return { calls, fetchImpl };
}

describe('createServerRegistry', () => {
  describe('server profile management and persistence', () => {
    it('should hydrate saved profiles from PersistedStorage and select the persisted active server', () => {
      const storage = createPersistedStorage({ backend: createMemoryStorageDriver(), namespace: 'reg' });
      const first = createServerRegistry({
        storage,
        initialServers: [{ id: 'srv-1', name: 'Home', url: 'https://home.local/', flavor: 'jellyfin' }],
      });
      first.upsertServer({ id: 'srv-2', name: 'Cloud OTT', url: 'https://ott.example.com///', flavor: 'ott' });
      first.setActiveServer('srv-2');

      const rehydrated = createServerRegistry({ storage });
      assert.equal(rehydrated.listServers().length, 2);
      assert.equal(rehydrated.getActiveServer()?.id, 'srv-2');
      assert.equal(rehydrated.getActiveServer()?.url, 'https://ott.example.com');
    });

    it('should return null when selecting an unknown server id', () => {
      const registry = createServerRegistry();
      assert.equal(registry.setActiveServer('missing-id'), null);
      assert.equal(registry.getActiveServer(), null);
    });

    it('should fall back to the next remaining server when the active server is removed', () => {
      const registry = createServerRegistry({
        initialServers: [
          { id: 'srv-a', name: 'A', url: 'https://a.local', flavor: 'jellyfin' },
          { id: 'srv-b', name: 'B', url: 'https://b.local', flavor: 'ott' },
        ],
      });
      assert.equal(registry.getActiveServer()?.id, 'srv-a');
      assert.equal(registry.removeServer('srv-a'), true);
      assert.equal(registry.getActiveServer()?.id, 'srv-b');
      assert.equal(registry.removeServer('srv-unknown'), false);
    });
  });

  describe('pingServer health discovery', () => {
    it('should return parsed public server metadata when /System/Info/Public responds 200', async () => {
      const { fetchImpl } = createRecordedFetch(() => ({
        status: 200,
        payload: { ServerName: 'Living Room JF', Version: '10.10.3', StartupWizardCompleted: true },
      }));
      const registry = createServerRegistry({ fetchImpl });

      const result = await registry.pingServer('https://media.local///');
      assert.deepEqual(result, {
        ok: true,
        url: 'https://media.local',
        serverName: 'Living Room JF',
        version: '10.10.3',
        startupWizardCompleted: true,
      });
    });

    it('should return ok false when URL is empty, HTTP fails, or fetch throws', async () => {
      const emptyResult = await createServerRegistry({ fetchImpl: null }).pingServer('');
      assert.deepEqual(emptyResult, { ok: false, url: '' });

      const httpFail = await createServerRegistry({
        fetchImpl: createRecordedFetch(() => ({ status: 503, payload: {} })).fetchImpl,
      }).pingServer('https://down.local');
      assert.equal(httpFail.ok, false);

      const thrown = await createServerRegistry({
        fetchImpl: async () => { throw new Error('ECONNREFUSED'); },
      }).pingServer('https://offline.local');
      assert.equal(thrown.ok, false);
    });
  });
});

describe('createInMemoryBackendAdapter', () => {
  describe('auth and profile workflows', () => {
    it('should support password, QuickConnect, device code sign-in and sign-out transitions', async () => {
      const backend = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
      const signedIn = await backend.auth.signInWithPassword({ username: 'brad' });
      assert.equal(signedIn.authenticated, true);
      assert.equal(backend.auth.getSession().user.name, 'brad');

      const qc = await backend.auth.initiateQuickConnect();
      assert.ok(qc.code && qc.secret);
      assert.equal((await backend.auth.pollQuickConnect(qc.secret)).authenticated, true);

      const dc = await backend.auth.initiateDeviceCode();
      assert.ok(dc.code && dc.deviceCode && dc.verificationUrl);
      assert.equal((await backend.auth.pollDeviceCode(dc.deviceCode)).authenticated, true);

      const signedOut = await backend.auth.signOut();
      assert.equal(signedOut.authenticated, false);
      assert.equal(backend.auth.getSession().authenticated, false);
    });

    it('should list, create, update, select, and remove user profiles', async () => {
      const backend = createInMemoryBackendAdapter({ flavor: 'ott' });
      const initial = await backend.profiles.list();
      assert.ok(initial.length >= 1);

      const created = await backend.profiles.upsert({ name: 'Kids', maturity: 'TV-Y' });
      assert.ok(created.id);
      const updated = await backend.profiles.upsert({ id: created.id, name: 'Kids Corner' });
      assert.equal(updated.name, 'Kids Corner');

      await backend.profiles.select(created.id);
      assert.equal(backend.auth.getSession().activeProfileId, created.id);

      await backend.profiles.remove(created.id);
      assert.equal((await backend.profiles.list()).some((p) => p.id === created.id), false);
    });
  });

  describe('catalog, userData, and playback workflows', () => {
    it('should expose distinct libraries and playback formats for Jellyfin vs OTT flavors', async () => {
      const jf = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
      const ott = createInMemoryBackendAdapter({ flavor: 'ott' });

      const jfLibs = await jf.catalog.getLibraries();
      const ottLibs = await ott.catalog.getLibraries();
      assert.ok(jfLibs.some((l) => l.kind === 'livetv'));
      assert.ok(ottLibs.some((l) => l.id === 'all'));

      const jfPlay = await jf.playback.resolvePlaybackInfo('ep-1', { lowMemoryMode: true });
      const ottPlay = await ott.playback.resolvePlaybackInfo('ep-1');
      assert.equal(jfPlay.format, 'hls');
      assert.equal(jfPlay.playMethod, 'Transcode');
      assert.ok(jfPlay.sampleSubtitlesVtt?.includes('WEBVTT'));
      assert.equal(ottPlay.format, 'dash');
      assert.equal(ottPlay.adBreaks.length, 1);
    });

    it('should browse with library, genre, and rating sort, plus resolve details, seasons, episodes, similar, and search', async () => {
      const backend = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
      const home = await backend.catalog.getHomeFeed();
      assert.ok(home.hero);
      assert.ok(home.rails.length >= 1);

      const byRating = await backend.catalog.browse({ sort: 'rating' });
      assert.ok(byRating.total > 0);
      const byGenre = await backend.catalog.browse({ libraryId: 'all', genre: 'Science' });
      assert.ok(byGenre.items.every((i) => i.genres.includes('Science')));

      const firstId = home.hero.id;
      const details = await backend.catalog.getItemDetails(firstId);
      assert.equal(details?.id, firstId);
      assert.ok(Array.isArray(await backend.catalog.getSeasons(firstId)));
      assert.ok(Array.isArray(await backend.catalog.getEpisodes(firstId)));
      assert.equal((await backend.catalog.getSimilar(firstId)).some((i) => i.id === firstId), false);

      const allSearch = await backend.catalog.search('');
      assert.equal(allSearch.length, byRating.total);
      const filteredSearch = await backend.catalog.search(home.hero.title.slice(0, 4));
      assert.ok(filteredSearch.length >= 1);
    });

    it('should update watchlist, played state, ratings, playlists, and watch history on playback progress', async () => {
      const backend = createInMemoryBackendAdapter({ flavor: 'ott' });
      const feed = await backend.catalog.getHomeFeed();
      assert.ok(feed.hero);
      const itemId = feed.hero.id;

      await backend.userData.toggleWatchlist(itemId, true);
      assert.ok((await backend.userData.getWatchlist()).some((i) => i.id === itemId));
      await backend.userData.toggleWatchlist(itemId);
      assert.equal((await backend.userData.getWatchlist()).some((i) => i.id === itemId), false);

      assert.deepEqual(await backend.userData.setPlayed(itemId, true), { itemId, played: true });
      assert.deepEqual(await backend.userData.setPlayed(itemId, false), { itemId, played: false });
      assert.deepEqual(await backend.userData.rateItem(itemId, 5), { itemId, rating: 5 });

      const pl = await backend.userData.createPlaylist({ name: 'Weekend', itemIds: [itemId] });
      assert.ok((await backend.userData.getPlaylists()).some((p) => p.id === pl.id));

      await backend.playback.reportProgress({ itemId, positionSec: 120 });
      await backend.playback.reportProgress({ itemId, positionSec: 240 });
      assert.equal((await backend.userData.getWatchHistory())[0]?.resumeSec, 240);
      assert.deepEqual(await backend.playback.stopPlayback({ itemId, positionSec: 240 }), {
        stopped: true,
        itemId,
        positionSec: 240,
      });

      await backend.userData.clearWatchHistory();
      assert.equal((await backend.userData.getWatchHistory()).length, 0);
    });

    it('should expose ecosystem channels, guide, syncPlay, remote sessions, downloads, and admin info', async () => {
      const backend = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
      assert.ok((await backend.liveTv.getChannels()).length >= 1);
      assert.ok((await backend.liveTv.getGuide()).length >= 1);
      assert.ok((await backend.syncPlay.listGroups()).length >= 0);
      assert.ok((await backend.sessions.listRemoteSessions()).length >= 1);

      const dl = await backend.downloads.requestOfflineEntitlement('ep-1');
      assert.ok(dl.downloadUrl.includes('ep-1'));
      const info = await backend.admin.getServerInfo();
      assert.ok(info.provider.includes('jellyfin'));
      await assert.rejects(() => backend.syncPlay.joinGroup({ groupId: 'missing' }), /not found/);
      await assert.rejects(() => backend.sessions.sendRemoteCommand({ sessionId: 'missing', command: 'Pause' }), /not found/);
    });
  });
});

describe('createJellyfinBackendAdapter', () => {
  describe('auth, profiles, and catalog REST endpoints', () => {
    it('should authenticate via password and QuickConnect, expose MediaBrowser auth header, and sign out', async () => {
      let pollCount = 0;
      const { calls, fetchImpl } = createRecordedFetch((call) => {
        if (call.path === '/System/Info/Public') return { ServerName: 'JF-Lab' };
        if (call.path === '/Users/AuthenticateByName') {
          return { AccessToken: 'tok-pw', User: { Id: 'u-1', Name: 'Admin', Policy: { IsAdministrator: true } } };
        }
        if (call.path === '/QuickConnect/Initiate') return { Code: '111222', Secret: 'sec-1' };
        if (call.path === '/QuickConnect/Connect') {
          pollCount += 1;
          return { Authenticated: pollCount > 1 };
        }
        if (call.path === '/Users/AuthenticateWithQuickConnect') {
          return { AccessToken: 'tok-qc', User: { Id: 'u-2', Name: 'TV User', Policy: { IsAdministrator: false } } };
        }
        return {};
      });

      const jf = createJellyfinBackendAdapter({ serverUrl: 'https://jf.local/', fetchImpl });
      assert.deepEqual(await jf.auth.discoverServer(), { ServerName: 'JF-Lab' });

      const pw = await jf.auth.signInWithPassword({ username: 'admin', password: 'secret' });
      assert.equal(pw.user.isAdmin, true);
      assert.ok(jf.buildAuthHeader().includes('Token="tok-pw"'));

      const profiles = await jf.profiles.list();
      assert.equal(profiles[0]?.id, 'u-1');
      assert.deepEqual(await jf.profiles.select('u-1'), { activeProfileId: 'u-1' });
      assert.deepEqual(await jf.profiles.upsert({ id: 'u-1', name: 'Admin' }), { id: 'u-1', name: 'Admin' });
      await assert.rejects(() => jf.profiles.remove('u-1'), /server accounts/i);

      const qc = await jf.auth.initiateQuickConnect();
      assert.equal(qc.code, '111222');
      assert.equal((await jf.auth.pollQuickConnect(qc.secret)).authenticated, false);
      const qcAuthed = await jf.auth.pollQuickConnect(qc.secret);
      assert.equal(qcAuthed.authenticated, true);
      assert.equal(qcAuthed.accessToken, 'tok-qc');

      await jf.auth.signOut();
      assert.equal(jf.auth.getSession().authenticated, false);
      assert.ok(calls.some((c) => c.path === '/Sessions/Logout'));
    });

    it('should query Jellyfin catalog, userData, and playback REST endpoints across DirectPlay, DirectStream, and Transcode', async () => {
      const sampleRaw = { Id: 'it-1', Name: 'Cosmos', Type: 'Series', ProductionYear: 2025 };
      const { calls, fetchImpl } = createRecordedFetch((call) => {
        if (call.path === '/Users/AuthenticateByName') {
          return { AccessToken: 'tok-1', User: { Id: 'u-9', Name: 'User' } };
        }
        if (call.path.endsWith('/Views')) return { Items: [{ Id: 'v-1', Name: 'Movies', CollectionType: 'movies' }] };
        if (call.path.endsWith('/Items/Latest')) return [sampleRaw];
        if (call.path.endsWith('/Search/Hints')) return { SearchHints: [{ Id: 'it-1', Name: 'Cosmos', Type: 'Series', ProductionYear: 2025 }] };
        if (call.path.endsWith('/PlaybackInfo')) {
          const idx = call.body?.AudioStreamIndex;
          if (idx === 1) {
            return {
              PlaySessionId: 'ps-1',
              MediaSources: [{ Id: 'ms-1', SupportsDirectPlay: true, MediaStreams: [{ Type: 'Audio', Language: 'en' }, { Type: 'Subtitle', Language: 'es' }] }],
            };
          }
          if (idx === 2) {
            return { PlaySessionId: 'ps-2', MediaSources: [{ Id: 'ms-2', SupportsDirectStream: true }] };
          }
          return { PlaySessionId: 'ps-3', MediaSources: [{ Id: 'ms-3', TranscodingUrl: '/videos/it-1/master.m3u8' }] };
        }
        if (call.path.endsWith('/Items/it-1')) return sampleRaw;
        return { Items: [sampleRaw], TotalRecordCount: 1 };
      });

      const jf = createJellyfinBackendAdapter({ serverUrl: 'https://jf.local', fetchImpl });
      await jf.auth.signInWithPassword({ username: 'u', password: 'p' });

      assert.equal((await jf.catalog.getLibraries())[0]?.id, 'v-1');
      const feed = await jf.catalog.getHomeFeed();
      assert.equal(feed.hero?.id, 'it-1');
      assert.equal((await jf.catalog.browse({ libraryId: 'v-1', page: 2, pageSize: 10 })).total, 1);
      assert.equal((await jf.catalog.getItemDetails('it-1')).id, 'it-1');
      assert.equal((await jf.catalog.getSeasons('it-1')).length, 1);
      assert.equal((await jf.catalog.getEpisodes('it-1', 's-1')).length, 1);
      assert.equal((await jf.catalog.getSimilar('it-1')).length, 1);
      assert.equal((await jf.catalog.search('Cos')).length, 1);

      assert.equal((await jf.userData.getWatchlist()).length, 1);
      assert.deepEqual(await jf.userData.toggleWatchlist('it-1', true), { itemId: 'it-1', inWatchlist: true });
      assert.deepEqual(await jf.userData.toggleWatchlist('it-1', false), { itemId: 'it-1', inWatchlist: false });
      assert.equal((await jf.userData.getWatchHistory()).length, 1);
      assert.equal((await jf.userData.clearWatchHistory()).cleared, false);
      assert.deepEqual(await jf.userData.setPlayed('it-1', true), { itemId: 'it-1', played: true });
      assert.deepEqual(await jf.userData.setPlayed('it-1', false), { itemId: 'it-1', played: false });
      assert.equal((await jf.userData.getPlaylists()).length, 1);
      await jf.userData.createPlaylist({ name: 'Sci-Fi', itemIds: ['it-1'] });

      const dp = await jf.playback.resolvePlaybackInfo('it-1', { audioStreamIndex: 1 });
      assert.equal(dp.playMethod, 'DirectPlay');
      assert.deepEqual(dp.audioTracks, ['en']);
      assert.deepEqual(dp.subtitleTracks, ['off', 'es']);
      const ds = await jf.playback.resolvePlaybackInfo('it-1', { audioStreamIndex: 2 });
      assert.equal(ds.playMethod, 'DirectStream');
      const tc = await jf.playback.resolvePlaybackInfo('it-1', { audioStreamIndex: 3 });
      assert.equal(tc.playMethod, 'Transcode');
      assert.equal(tc.streamUrl, 'https://jf.local/videos/it-1/master.m3u8');

      await jf.playback.reportProgress({ itemId: 'it-1', positionSec: 42, state: 'paused', playSessionId: 'ps-1' });
      await jf.playback.stopPlayback({ itemId: 'it-1', positionSec: 42, playSessionId: 'ps-1' });
      assert.ok(calls.some((c) => c.path === '/Sessions/Playing/Progress' && c.body?.IsPaused === true));
      assert.ok(calls.some((c) => c.path === '/Sessions/Playing/Stopped'));
    });

    it('should invoke Jellyfin ecosystem, adminExtended, metadata, wizard, and connectSocket endpoints', async () => {
      const { calls, fetchImpl } = createRecordedFetch((call) => {
        if (call.path === '/Users' || call.path === '/ScheduledTasks' || call.path === '/System/Logs' || call.path === '/SyncPlay/List' || call.path === '/Sessions' || call.path === '/Items/RemoteSearch/Movie') {
          return [{ Id: 'row-1', id: 'row-1' }];
        }
        if (call.path === '/Auth/Keys') return { Items: [{ AccessToken: 'k-1' }] };
        if (call.path === '/SyncPlay/New') return { GroupId: 'g-1', GroupName: 'Movie Night' };
        if (call.path === '/SyncPlay/Join') return { GroupId: 'g-1' };
        return { Items: [{ Id: 'ch-1', Name: 'Ch 1' }] };
      });

      const jf = createJellyfinBackendAdapter({ serverUrl: 'https://jf.local', fetchImpl });
      assert.equal((await jf.liveTv.getChannels()).length, 1);
      assert.equal((await jf.liveTv.getGuide({ startIso: '2026-01-01', endIso: '2026-01-02' })).length, 1);
      assert.equal((await jf.liveTv.listTimers()).length, 1);
      await jf.liveTv.scheduleTimer({ programId: 'p-1', channelId: 'ch-1', name: 'News' });
      assert.deepEqual(await jf.liveTv.cancelTimer('t-1'), { cancelled: 't-1' });

      assert.equal((await jf.syncPlay.listGroups()).length, 1);
      assert.equal((await jf.syncPlay.createGroup({ name: 'Movie Night' })).id, 'g-1');
      assert.equal((await jf.syncPlay.joinGroup({ groupId: 'g-1' })).id, 'g-1');
      await jf.syncPlay.sendCommand({ groupId: 'g-1', command: 'play' });
      await jf.syncPlay.sendCommand({ groupId: 'g-1', command: 'pause' });
      await jf.syncPlay.sendCommand({ groupId: 'g-1', command: 'seek', positionSec: 30 });
      await assert.rejects(() => jf.syncPlay.sendCommand({ command: 'rewind' }), /Unsupported SyncPlay/);
      await jf.syncPlay.leaveGroup();

      assert.equal((await jf.sessions.listRemoteSessions()).length, 1);
      await jf.sessions.sendRemoteCommand({ sessionId: 's-1', command: 'playItem', itemId: 'it-1' });
      await jf.sessions.sendRemoteCommand({ sessionId: 's-1', command: 'Pause' });

      const dl = await jf.downloads.requestOfflineEntitlement('it-1');
      assert.ok(dl.downloadUrl.includes('/Items/it-1/Download'));
      await jf.admin.getServerInfo();
      assert.deepEqual(await jf.admin.triggerLibraryRefresh(), { refreshStarted: true });

      assert.equal((await jf.adminExtended.listUsers()).length, 1);
      assert.equal((await jf.adminExtended.listScheduledTasks()).length, 1);
      assert.deepEqual(await jf.adminExtended.runScheduledTask('task-1'), { started: true, taskId: 'task-1' });
      assert.equal((await jf.adminExtended.listApiKeys()).length, 1);
      assert.deepEqual(await jf.adminExtended.createApiKey('OpenClient'), { created: true, appName: 'OpenClient' });
      assert.deepEqual(await jf.adminExtended.revokeApiKey('k-1'), { revoked: true, key: 'k-1' });
      assert.equal((await jf.adminExtended.listServerLogs()).length, 1);

      assert.deepEqual(await jf.metadata.updateItem('it-1', { Name: 'Renamed' }), { updated: true, itemId: 'it-1' });
      assert.equal((await jf.metadata.identifyItem('it-1', { Name: 'Cosmos' })).length, 1);
      await jf.metadata.createCollection('Favorites', ['it-1', 'it-2']);

      assert.deepEqual(await jf.wizard.updateStartupConfiguration({ UICulture: 'en-US' }), { saved: true });
      assert.deepEqual(await jf.wizard.createInitialAdminUser({ name: 'root', password: 'pw' }), { saved: true });
      assert.deepEqual(await jf.wizard.completeStartupWizard(), { completed: true });

      const sock = jf.connectSocket({
        webSocketFactory: () => ({ readyState: 1, send() {}, close() {}, addEventListener() {} }),
      });
      assert.equal(typeof sock.connect, 'function');
      assert.ok(calls.some((c) => c.path === '/Startup/Complete'));
    });
  });
});

describe('createStreamingOttBackendAdapter', () => {
  describe('auth, auto-refresh, profiles, catalog, userData, playback, and capability errors', () => {
    it('should perform OAuth flows, auto-refresh expired access tokens on 401, and manage profiles', async () => {
      let protectedCalls = 0;
      const { calls, fetchImpl } = createRecordedFetch((call) => {
        if (call.path === '/auth/v1/token' && call.body?.grant_type === 'password') {
          return { access_token: 'expired-tok', refresh_token: 'ref-1', account_id: 'acc-7', subscription_tier: 'ultra' };
        }
        if (call.path === '/auth/v1/token' && call.body?.grant_type === 'refresh_token') {
          return { access_token: 'fresh-tok' };
        }
        if (call.path === '/auth/v1/device/code') {
          return { user_code: 'ABCD', device_code: 'dc-1', verification_uri: 'https://ott.example/activate', expires_in: 300 };
        }
        if (call.path === '/auth/v1/token' && call.body?.grant_type === 'device_code') {
          return { access_token: 'dc-tok', refresh_token: 'dc-ref', account_id: 'acc-8' };
        }
        if (call.path === '/accounts/v1/me/multiprofiles' && call.method === 'GET') {
          protectedCalls += 1;
          if (protectedCalls === 1) return { status: 401, payload: { error: 'expired' } };
          return { profiles: [{ id: 'p-1', name: 'Main' }] };
        }
        return { ok: true };
      });

      const ott = createStreamingOttBackendAdapter({ baseUrl: 'https://ott.example/', fetchImpl });
      const signed = await ott.auth.signInWithPassword({ email: 'u@example.com', password: 'pw' });
      assert.equal(signed.user.plan, 'ultra');

      const profiles = await ott.profiles.list();
      assert.equal(profiles[0]?.id, 'p-1');
      assert.equal(ott.auth.getSession().accessToken, 'fresh-tok');

      await ott.profiles.select('p-1');
      await ott.profiles.upsert({ id: 'p-1', name: 'Updated' });
      await ott.profiles.upsert({ name: 'New Profile' });
      await ott.profiles.remove('p-1');

      const dc = await ott.auth.initiateDeviceCode();
      assert.equal(dc.code, 'ABCD');
      assert.equal((await ott.auth.pollDeviceCode(dc.deviceCode)).accessToken, 'dc-tok');

      await ott.auth.signOut();
      assert.equal(ott.auth.getSession().authenticated, false);
      assert.ok(calls.some((c) => c.method === 'PATCH' && c.path === '/accounts/v1/me/multiprofiles/p-1'));
      assert.ok(calls.some((c) => c.method === 'POST' && c.path === '/accounts/v1/me/multiprofiles'));
    });

    it('should map OTT catalog, userData, playback, liveTv, downloads, and reject unsupported capabilities', async () => {
      const rawItem = { id: 'ott-1', title: 'Frontier', kind: 'SERIES' };
      const { fetchImpl } = createRecordedFetch((call) => {
        if (call.path === '/content/v2/discover/home_feed') {
          return { hero: rawItem, continue_watching: [rawItem], next_up: [rawItem], rails: [{ id: 'r1', title: 'Top', items: [rawItem] }] };
        }
        if (call.path === '/content/v2/cms/objects/ott-1') return rawItem;
        if (call.path === '/content/v2/live/schedule') return { programs: [{ id: 'epg-1' }] };
        if (call.path === '/playback/v2/ott-1/play') {
          return { url: 'https://cdn.ott/ott-1.mpd', token: 'lease-1', max_concurrent_streams: 3, active_streams: 1 };
        }
        return { items: [rawItem], total: 1 };
      });

      const ott = createStreamingOttBackendAdapter({ baseUrl: 'https://ott.example', fetchImpl });
      assert.equal((await ott.catalog.getLibraries()).length, 3);
      assert.equal((await ott.catalog.getHomeFeed()).hero?.id, 'ott-1');
      assert.equal((await ott.catalog.browse({ libraryId: 'simulcast', genre: 'Sci-Fi' })).total, 1);
      assert.equal((await ott.catalog.getItemDetails('ott-1')).id, 'ott-1');
      assert.equal((await ott.catalog.getSeasons('ott-1')).length, 1);
      assert.equal((await ott.catalog.getEpisodes('s-1')).length, 1);
      assert.equal((await ott.catalog.getSimilar('ott-1')).length, 1);
      assert.equal((await ott.catalog.search('Front')).length, 1);

      assert.equal((await ott.userData.getWatchlist()).length, 1);
      assert.deepEqual(await ott.userData.toggleWatchlist('ott-1', true), { itemId: 'ott-1', inWatchlist: true });
      assert.deepEqual(await ott.userData.toggleWatchlist('ott-1', false), { itemId: 'ott-1', inWatchlist: false });
      assert.equal((await ott.userData.getWatchHistory()).length, 1);
      assert.deepEqual(await ott.userData.clearWatchHistory(), { cleared: true });
      assert.deepEqual(await ott.userData.setPlayed('ott-1', true), { itemId: 'ott-1', played: true });
      assert.deepEqual(await ott.userData.rateItem('ott-1', 4), { itemId: 'ott-1', rating: 4 });
      assert.equal((await ott.userData.getPlaylists()).length, 1);
      await ott.userData.createPlaylist({ name: 'Watch Later', itemIds: ['ott-1'] });

      const play = await ott.playback.resolvePlaybackInfo('ott-1');
      assert.equal(play.streamUrl, 'https://cdn.ott/ott-1.mpd');
      assert.equal(play.maxConcurrentStreams, 3);
      await ott.playback.reportProgress({ itemId: 'ott-1', positionSec: 90, state: 'playing', sessionToken: 'lease-1' });
      await ott.playback.stopPlayback({ itemId: 'ott-1', positionSec: 90, sessionToken: 'lease-1' });

      assert.equal((await ott.liveTv.getChannels()).length, 1);
      assert.equal((await ott.liveTv.getGuide({ startIso: '2026-01-01' })).length, 1);
      assert.deepEqual(await ott.liveTv.listTimers(), []);
      await assert.rejects(() => ott.liveTv.scheduleTimer(), /DVR recording timers/);

      assert.deepEqual(await ott.syncPlay.listGroups(), []);
      assert.deepEqual(await ott.syncPlay.leaveGroup(), { left: true });
      await assert.rejects(() => ott.syncPlay.createGroup(), /SyncPlay/);
      await assert.rejects(() => ott.syncPlay.joinGroup(), /SyncPlay/);
      await assert.rejects(() => ott.syncPlay.sendCommand(), /SyncPlay/);

      assert.deepEqual(await ott.sessions.listRemoteSessions(), []);
      await assert.rejects(() => ott.sessions.sendRemoteCommand(), /Remote session casting/);

      await ott.downloads.requestOfflineEntitlement('ott-1');
      assert.equal((await ott.admin.getServerInfo()).managedCloud, true);
      await assert.rejects(() => ott.admin.triggerLibraryRefresh(), /Server library refresh/);
    });
  });
});
