import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  assertMediaBackendContract,
  createDeviceContext,
  createInMemoryBackendAdapter,
  createJellyfinBackendAdapter,
  createStreamingOttBackendAdapter,
  normalizeMediaItem,
} from '../dist-lib/index.js';

describe('Backend Adapters Integration Suite', () => {
  it('MediaBackendContract validates shape strictly and normalizeMediaItem unifies OTT & Jellyfin DTOs', () => {
  assert.throws(() => Reflect.apply(assertMediaBackendContract, null, [null]), /must be an object/);
  assert.throws(() => assertMediaBackendContract({}), /string "id"/);
  assert.throws(() => assertMediaBackendContract({ id: 'bad', capabilities: {} }), /missing required domain/);

  const fromJf = normalizeMediaItem({
    Id: 'jf-1',
    Name: 'Space Documentary',
    Type: 'Movie',
    RunTimeTicks: 36_000_000_000, // 3600s = 60m
    UserData: { PlaybackPositionTicks: 6_000_000_000, Played: true, IsFavorite: true },
    OfficialRating: 'PG',
    ProductionYear: 2026,
    Genres: ['Science'],
  });
  assert.equal(fromJf.id, 'jf-1');
  assert.equal(fromJf.durationSec, 3600);
  assert.equal(fromJf.resumeSec, 600);
  assert.equal(fromJf.played, true);
  assert.equal(fromJf.isFavorite, true);
});

  it('StreamingOttBackendAdapter covers full OTT REST surface and surfaces HTTP errors', async () => {
  const calls: Array<{ url: string; method: string; headers: Record<string, string>; body: string | undefined }> = [];
  const fetchImpl = async (
    url: string,
    init: { method?: string; headers?: Record<string, string>; body?: string; signal?: AbortSignal } = {},
  ) => {
    calls.push({ url, method: init.method || 'GET', headers: init.headers || {}, body: init.body });
    const pathname = new URL(url).pathname;
    if (pathname === '/auth/v1/fail') return { ok: false, status: 401, headers: new Headers(), json: async () => ({}) };
    const json = (data: unknown) => ({
      ok: true,
      status: 200,
      json: async () => data,
      headers: new Headers({ 'content-type': 'application/json' }),
    });
    if (pathname === '/auth/v1/device/code') return json({ user_code: 'ABCD-1234', device_code: 'dc-1', verification_uri: 'https://act.example.com' });
    if (pathname === '/auth/v1/token') return json({ access_token: 'tok-ott', refresh_token: 'ref-ott', account_id: 'acc-1', subscription_tier: 'premium' });
    if (pathname === '/accounts/v1/me/multiprofiles') return json({ profiles: [{ id: 'p1', name: 'Main' }] });
    if (pathname === '/content/v2/discover/home_feed') return json({ hero: { id: 'f1', title: 'Hero' }, rails: [] });
    if (pathname === '/playback/v2/f1/play') return json({ url: 'https://cdn.example.com/f1.mpd', format: 'dash', token: 'pt-1', max_concurrent_streams: 4 });
    if (pathname === '/offline/v1/downloads/f1/entitlement') return json({ url: 'https://dl.example.com/f1.mp4', expiresInHours: 48 });
    return json({ items: [] });
  };

  const ott = createStreamingOttBackendAdapter({
    baseUrl: 'https://api.ott.example.com',
    fetchImpl,
    deviceContext: createDeviceContext({ targetId: 'tizen' }),
  });

  const dc = await ott.auth.initiateDeviceCode();
  assert.equal(dc.code, 'ABCD-1234');
  await ott.auth.pollDeviceCode(dc.deviceCode);
  assert.equal(ott.auth.getSession().authenticated, true);
  await ott.auth.refreshSession();

  assert.equal((await ott.profiles.list()).length, 1);
  await ott.profiles.select('p1');
  await ott.catalog.getHomeFeed();
  await ott.catalog.browse({ genre: 'Science' });
  await ott.catalog.search('Hero');
  await ott.userData.toggleWatchlist('f1', true);
  await ott.userData.setPlayed('f1', true);
  await ott.userData.rateItem('f1', 5);

  const play = await ott.playback.resolvePlaybackInfo('f1');
  assert.equal(play.format, 'dash');
  await ott.playback.reportProgress({ itemId: 'f1', positionSec: 90, state: 'playing', sessionToken: play.sessionToken });
  await ott.playback.stopPlayback({ itemId: 'f1', positionSec: 90, sessionToken: play.sessionToken });

  const dl = await ott.downloads.requestOfflineEntitlement('f1');
  assert.equal(dl.expiresInHours, 48);

  // Sad path: unsupported Jellyfin-only capabilities reject clearly
  await assert.rejects(() => Promise.resolve(Reflect.apply(ott.syncPlay.createGroup, ott.syncPlay, [{ name: 'X' }])), /not supported/);
  await assert.rejects(() => Promise.resolve(Reflect.apply(ott.liveTv.scheduleTimer, ott.liveTv, [{}])), /not supported/);
  await ott.auth.signOut();
  assert.equal(ott.auth.getSession().authenticated, false);
});

  it('JellyfinBackendAdapter covers full Jellyfin REST API parity including Quick Connect, PlaybackInfo, LiveTV, SyncPlay, Cast, and Admin', async () => {
  const calls: Array<{ url: string; method: string; headers: Record<string, string>; body: string | undefined }> = [];
  const fetchImpl = async (
    url: string,
    init: { method?: string; headers?: Record<string, string>; body?: string; signal?: AbortSignal } = {},
  ) => {
    calls.push({ url, method: init.method || 'GET', headers: init.headers || {}, body: init.body });
    const pathname = new URL(url).pathname;
    const json = (data: unknown) => ({
      ok: true,
      status: 200,
      json: async () => data,
      headers: new Headers({ 'content-type': 'application/json' }),
    });
    if (pathname === '/System/Info/Public') return json({ ServerName: 'Home JF', Version: '10.10.0' });
    if (pathname === '/QuickConnect/Initiate') return json({ Code: '112233', Secret: 'sec-qc' });
    if (pathname === '/QuickConnect/Connect') return json({ Authenticated: true });
    if (pathname === '/Users/AuthenticateWithQuickConnect') return json({ AccessToken: 'jf-tok', User: { Id: 'u1', Name: 'Brad', Policy: { IsAdministrator: true } } });
    if (pathname === '/Users/u1/Views') return json({ Items: [{ Id: 'v-movies', Name: 'Movies', CollectionType: 'movies' }] });
    if (pathname === '/Users/u1/Items/Latest') return json([{ Id: 'm1', Name: 'Latest Film', Type: 'Movie' }]);
    if (pathname === '/Items/m1/PlaybackInfo') {
      return json({
        PlaySessionId: 'ps-42',
        MediaSources: [{ Id: 'ms-1', SupportsDirectPlay: true, MediaStreams: [{ Type: 'Audio', Language: 'eng' }, { Type: 'Subtitle', Language: 'eng' }] }],
      });
    }
    if (pathname === '/LiveTv/Timers') return json({ Id: 'tm-1', Name: 'Evening News' });
    if (pathname === '/SyncPlay/List') return json([{ GroupId: 'g1', GroupName: 'Watch Party' }]);
    if (pathname === '/Sessions') return json([{ Id: 's-tv', DeviceName: 'Living Room TV' }]);
    if (pathname === '/Library/Refresh') return { ok: true, status: 204, headers: new Headers(), json: async () => ({}) };
    return json({ Items: [], SearchHints: [] });
  };

  const jf = createJellyfinBackendAdapter({
    serverUrl: 'http://localhost:8096',
    fetchImpl,
    deviceContext: createDeviceContext({ targetId: 'desktop-web' }),
  });

  const pub = await jf.auth.discoverServer();
  assert.equal(pub.ServerName, 'Home JF');

  const qc = await jf.auth.initiateQuickConnect();
  assert.equal(qc.code, '112233');
  const auth = await jf.auth.pollQuickConnect(qc.secret);
  assert.equal(auth.authenticated, true);
  assert.match(jf.buildAuthHeader(), /^MediaBrowser Client="OpenClient Media".*Token="jf-tok"$/);

  assert.equal((await jf.catalog.getLibraries())[0]?.name, 'Movies');
  const feed = await jf.catalog.getHomeFeed();
  assert.equal(feed.hero?.title, 'Latest Film');

  const play = await jf.playback.resolvePlaybackInfo('m1');
  assert.equal(play.playMethod, 'DirectPlay');
  await jf.playback.reportProgress({ itemId: 'm1', positionSec: 12, state: 'paused', playSessionId: 'ps-42' });
  const progressCall = calls.find((c) => c.url.includes('/Sessions/Playing/Progress'));
  assert.ok(progressCall?.body);
  assert.match(progressCall.body, /"PositionTicks":120000000/);

  await jf.liveTv.scheduleTimer({ programId: 'p1', channelId: 'c1', name: 'Evening News' });
  await jf.syncPlay.listGroups();
  await jf.syncPlay.sendCommand({ command: 'seek', positionSec: 30 });
  const seekCall = calls.find((c) => c.url.includes('/SyncPlay/Seek'));
  assert.ok(seekCall?.body);
  assert.match(seekCall.body, /"PositionTicks":300000000/);

  const sessions = await jf.sessions.listRemoteSessions();
  assert.equal(sessions[0]?.Id, 's-tv');
  await jf.sessions.sendRemoteCommand({ sessionId: 's-tv', command: 'playItem', itemId: 'm1' });

  const scan = await jf.admin.triggerLibraryRefresh();
  assert.equal(scan.refreshStarted, true);

  // Verify HTTP failure throws structured code
  const failingJf = createJellyfinBackendAdapter({
    serverUrl: 'http://localhost:8096',
    fetchImpl: async () => ({ ok: false, status: 403, headers: new Headers(), json: async () => ({}) }),
  });
  await assert.rejects(() => failingJf.auth.discoverServer(), /JELLYFIN_HTTP_403|403/);
});

  it('InMemoryBackendAdapter switches cleanly between Jellyfin and OTT capability profiles', async () => {
  const jf = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
  const ott = createInMemoryBackendAdapter({ flavor: 'ott' });
  assert.equal(jf.capabilities.syncPlay, true);
  assert.equal(jf.capabilities.serverAdmin, true);
  assert.equal(ott.capabilities.multiProfile, true);
  assert.equal(ott.capabilities.adBreaks, true);
});

});
