import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createJsonHttpClient } from '../../../dist-lib/backend/httpClient.js';
import {
  assertMediaBackendContract,
  createInMemoryBackendAdapter,
  createJellyfinBackendAdapter,
  createStreamingOttBackendAdapter,
  normalizeMediaItem,
} from '../../../dist-lib/backend/index.js';

describe('MediaBackendContract & normalizeMediaItem', () => {
  it('validates required adapter slices and rejects malformed objects', () => {
    const valid = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
    assert.equal(assertMediaBackendContract(valid), valid);
    assert.throws(() => assertMediaBackendContract({ id: 'broken' }), /capabilities/);
  });

  it('unifies raw Jellyfin and OTT item DTOs into canonical MediaItem shape', () => {
    const jfItem = normalizeMediaItem({
      Id: 'jf-1',
      Name: 'Orbital Mechanics',
      Type: 'Movie',
      RunTimeTicks: 36000000000,
    });
    const ottItem = normalizeMediaItem({
      id: 'ott-1',
      title: 'Deep Ocean',
      kind: 'DOCUMENTARY',
      durationSec: 1800,
    });

    assert.equal(jfItem.id, 'jf-1');
    assert.equal(jfItem.title, 'Orbital Mechanics');
    assert.equal(jfItem.durationSec, 3600);
    assert.equal(ottItem.id, 'ott-1');
    assert.equal(ottItem.durationSec, 1800);
  });
});

describe('createJsonHttpClient', () => {
  it('serializes query params, injects headers, parses JSON, and surfaces HTTP errors', async () => {
    const calls = [];
    const sut = createJsonHttpClient({
      origin: 'https://api.example.com/',
      getHeaders: () => ({ 'X-Test': '1' }),
      fetchImpl: async (url, init) => {
        calls.push({ url, init });
        if (url.includes('/fail')) {
          return { ok: false, status: 503, headers: new Map() };
        }
        return {
          ok: true,
          status: 200,
          headers: new Map([['content-type', 'application/json']]),
          json: async () => ({ status: 'ok' }),
        };
      },
    });

    const data = await sut('GET', '/health', { query: { page: 2 } });
    assert.deepEqual(data, { status: 'ok' });
    assert.equal(calls[0].url, 'https://api.example.com/health?page=2');
    assert.equal(calls[0].init.headers['X-Test'], '1');

    await assert.rejects(() => sut('GET', '/fail'), /503/);
  });
});

describe('createInMemoryBackendAdapter (Jellyfin & OTT flavors)', () => {
  let jfSut;
  let ottSut;

  beforeEach(() => {
    jfSut = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
    ottSut = createInMemoryBackendAdapter({ flavor: 'ott' });
  });

  it('supports Jellyfin Live TV DVR scheduling/cancellation, SyncPlay, Cast, and Admin scans', async () => {
    const timer = await jfSut.liveTv.scheduleTimer({
      programId: 'prog-1',
      channelId: 'ch-1',
      name: 'News',
    });
    assert.ok(timer.id);
    assert.ok((await jfSut.liveTv.listTimers()).some((t) => t.id === timer.id));

    await jfSut.liveTv.cancelTimer(timer.id);
    assert.equal((await jfSut.liveTv.listTimers()).some((t) => t.id === timer.id), false);

    const group = await jfSut.syncPlay.createGroup({ name: 'Friday Night' });
    assert.equal(group.name, 'Friday Night');

    const scan = await jfSut.admin.triggerLibraryRefresh();
    assert.ok(scan);
  });

  it('supports OTT profile CRUD, watchlist toggles, and watch history clearing', async () => {
    const created = await ottSut.profiles.upsert({ name: 'Kids', isKids: true });
    assert.ok((await ottSut.profiles.list()).some((p) => p.id === created.id));

    await ottSut.profiles.remove(created.id);
    assert.equal((await ottSut.profiles.list()).some((p) => p.id === created.id), false);

    const home = await ottSut.catalog.getHomeFeed();
    await ottSut.userData.toggleWatchlist(home.hero.id, true);
    assert.ok((await ottSut.userData.getWatchlist()).some((i) => i.id === home.hero.id));

    const cleared = await ottSut.userData.clearWatchHistory();
    assert.ok(cleared);
  });
});

describe('HTTP Backend Adapters (Jellyfin & Streaming OTT)', () => {
  it('maps Jellyfin REST endpoints and handles OTT capability constraints cleanly', async () => {
    const mockFetch = async (url) => ({
      ok: true,
      status: 200,
      headers: new Map([['content-type', 'application/json']]),
      json: async () => {
        if (url.includes('/Users/AuthenticateByName')) {
          return { AccessToken: 'jf-tok', User: { Id: 'u-1', Name: 'Brad' } };
        }
        if (url.includes('/System/Info')) {
          return { ServerName: 'HomeJF', Version: '10.9.0' };
        }
        return { Items: [], MediaSources: [{ Id: 'ms-1', SupportsDirectPlay: true }] };
      },
    });

    const jf = createJellyfinBackendAdapter({
      serverUrl: 'https://jf.local',
      fetchImpl: mockFetch,
    });
    const session = await jf.auth.signInWithPassword({ username: 'brad', password: 'pw' });
    assert.equal(session.accessToken, 'jf-tok');

    const ott = createStreamingOttBackendAdapter({
      baseUrl: 'https://ott.local',
      fetchImpl: mockFetch,
    });
    assert.equal(ott.capabilities.dvrTimers, false);
    assert.equal(ott.capabilities.multiProfile, true);
  });
});
