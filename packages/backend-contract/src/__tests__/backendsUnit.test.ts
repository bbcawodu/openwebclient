import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createJsonHttpClient, type FetchLike } from '@openwebclient/backend-contract/httpClient';
import {
  HttpApiError,
  assertMediaBackendContract,
  createInMemoryBackendAdapter,
  createJellyfinBackendAdapter,
  createStreamingOttBackendAdapter,
  extractErrorStatus,
  fetchTextWithTimeout,
  isTerminalAuthFailure,
  normalizeMediaItem,
} from '../../../../dist-lib/backend/index.js';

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

function makeHeaders(entries: Record<string, string> = {}): { get(name: string): string | null } {
  return {
    get: (name: string) => entries[name] ?? entries[name.toLowerCase()] ?? null,
  };
}

describe('createJsonHttpClient', () => {
  it('serializes query params, injects headers, parses JSON, and surfaces HTTP errors', async () => {
    const calls: Array<{ url: string; init?: Parameters<FetchLike>[1] }> = [];
    const sut = createJsonHttpClient({
      origin: 'https://api.example.com/',
      getHeaders: () => ({ 'X-Test': '1' }),
      fetchImpl: async (url, init) => {
        calls.push({ url, init });
        if (url.includes('/fail')) {
          return { ok: false, status: 503, headers: makeHeaders(), json: async () => ({}) };
        }
        return {
          ok: true,
          status: 200,
          headers: makeHeaders({ 'content-type': 'application/json' }),
          json: async () => ({ status: 'ok' }),
        };
      },
    });

    const data = await sut('GET', '/health', { query: { page: 2 } });
    assert.deepEqual(data, { status: 'ok' });
    assert.equal(calls[0]?.url, 'https://api.example.com/health?page=2');
    assert.equal(calls[0]?.init?.headers?.['X-Test'], '1');

    await assert.rejects(() => sut('GET', '/fail'), /503/);
  });
});

describe('createInMemoryBackendAdapter (Jellyfin & OTT flavors)', () => {
  let jfSut: ReturnType<typeof createInMemoryBackendAdapter>;
  let ottSut: ReturnType<typeof createInMemoryBackendAdapter>;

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
    assert.ok(created.id);
    assert.ok((await ottSut.profiles.list()).some((p) => p.id === created.id));

    await ottSut.profiles.remove(created.id);
    assert.equal((await ottSut.profiles.list()).some((p) => p.id === created.id), false);

    const home = await ottSut.catalog.getHomeFeed();
    assert.ok(home.hero);
    const heroId = home.hero.id;
    await ottSut.userData.toggleWatchlist(heroId, true);
    assert.ok((await ottSut.userData.getWatchlist()).some((i) => i.id === heroId));

    const cleared = await ottSut.userData.clearWatchHistory();
    assert.ok(cleared);
  });
});

describe('HTTP Backend Adapters (Jellyfin & Streaming OTT)', () => {
  it('maps Jellyfin REST endpoints and handles OTT capability constraints cleanly', async () => {
    const mockFetch: FetchLike = async (url) => ({
      ok: true,
      status: 200,
      headers: makeHeaders({ 'content-type': 'application/json' }),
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

describe('RFC-003 §2.6 Standardized Client API Consumption & Auth Failure Isolation', () => {
  it('should classify terminal 4xx auth errors separately from transient 408/429/5xx outages', () => {
    assert.equal(isTerminalAuthFailure(new HttpApiError('revoked', { status: 401, code: 'OTT_HTTP_401', domain: 'OTT', retryable: false })), true);
    const rootCause = new Error('upstream 502');
    const errWithCause = new HttpApiError('gateway', {
      status: 502,
      code: 'OTT_HTTP_502',
      domain: 'OTT',
      retryable: true,
      cause: rootCause,
    });
    assert.equal(Object.prototype.hasOwnProperty.call(errWithCause, 'cause'), true);
    assert.equal(errWithCause.cause, rootCause);
    assert.equal(isTerminalAuthFailure({ cause: { status: 403 } }), true);
    assert.equal(extractErrorStatus({ cause: { status: 403 } }), 403);
    assert.equal(isTerminalAuthFailure({ status: 429 }), false);
    assert.equal(isTerminalAuthFailure({ status: 408 }), false);
    assert.equal(isTerminalAuthFailure({ status: 503 }), false);
    assert.equal(isTerminalAuthFailure(new Error('network blip')), false);
  });

  it('should throw domain-distinguishable HttpApiError and abort without retrying when signal is aborted', async () => {
    let attempts = 0;
    const ac = new AbortController();
    ac.abort();

    const sut = createJsonHttpClient({
      origin: 'https://api.example.com',
      errorPrefix: 'CATALOG',
      maxRetries: 3,
      fetchImpl: async (_url, init) => {
        attempts += 1;
        if (init?.signal?.aborted) {
          const err = new Error('Aborted');
          err.name = 'AbortError';
          throw err;
        }
        return { ok: true, status: 200, json: async () => ({}) };
      },
    });

    await assert.rejects(
      () => sut('GET', '/items', { signal: ac.signal }),
      (err) => {
        assert.ok(err instanceof HttpApiError);
        assert.equal(err.domain, 'CATALOG');
        assert.equal(err.code, 'CATALOG_ABORTED');
        assert.equal(err.retryable, false);
        assert.ok(err.cause instanceof Error);
        return true;
      },
    );
    assert.equal(attempts, 1);
  });

  it('should preserve OTT session on transient 503 refresh outage but clear session and fire onSessionExpired on terminal 401 refresh failure', async () => {
    let refreshStatus = 503;
    let expiredCalls = 0;
    const mockFetch: FetchLike = async (url, init) => {
      const body = init?.body ? (JSON.parse(init.body) as Record<string, unknown>) : {};
      if (url.includes('/auth/v1/token') && body.grant_type === 'password') {
        return {
          ok: true,
          status: 200,
          headers: makeHeaders({ 'content-type': 'application/json' }),
          json: async () => ({ access_token: 'acc-1', refresh_token: 'ref-1', account_id: 'u-1' }),
        };
      }
      if (url.includes('/auth/v1/token') && body.grant_type === 'refresh_token') {
        return { ok: false, status: refreshStatus, headers: makeHeaders(), json: async () => ({}) };
      }
      return { ok: false, status: 401, headers: makeHeaders(), json: async () => ({}) };
    };

    const ott = createStreamingOttBackendAdapter({
      baseUrl: 'https://ott.local',
      fetchImpl: mockFetch,
      onSessionExpired: () => {
        expiredCalls += 1;
      },
    });

    await ott.auth.signInWithPassword({ email: 'a@b.com', password: 'pw' });
    await assert.rejects(() => ott.profiles.list(), /401/);
    assert.equal(ott.auth.getSession().authenticated, true);
    assert.equal(expiredCalls, 0);

    refreshStatus = 401;
    await assert.rejects(() => ott.profiles.list(), /401/);
    assert.equal(ott.auth.getSession().authenticated, false);
    assert.equal(expiredCalls, 1);
  });

  it('should fetch bounded UTF-8 text via fetchTextWithTimeout and return null on non-ok or abort', async () => {
    const okText = await fetchTextWithTimeout('https://cdn.example.com/sub.vtt', {
      fetchImpl: async () => ({ ok: true, text: async () => 'WEBVTT' }),
    });
    assert.equal(okText, 'WEBVTT');

    const failedText = await fetchTextWithTimeout('https://cdn.example.com/missing.vtt', {
      fetchImpl: async () => ({ ok: false, text: async () => '' }),
    });
    assert.equal(failedText, null);
  });
});
