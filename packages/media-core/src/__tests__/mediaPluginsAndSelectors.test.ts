import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createPluginRegistry } from '@openwebclient/core/pluginRegistry';
import { createDefaultClientState, createReactiveStore } from '@openwebclient/core/store/index';
import {
  createPlaybackEngine,
  createPlayerAnalyticsPlugin,
  createPlayerQoSPlugin,
  createSkipCuesPlugin,
  createWatchHistoryPlugin,
  episodeSelectors,
  markCorruptVideos,
  setCatalogWatchers,
} from '../../../../dist-lib/media/index.js';

describe('markCorruptVideos & createEpisodeSelectors', () => {
  afterEach(() => {
    mock.restoreAll();
  });

  it('quarantines malformed sources and logs error when all sources are corrupt', () => {
    const errorSpy = mock.method(console, 'error', () => {});
    const mixed = markCorruptVideos(
      [
        { id: 'v-good', url: 'https://cdn.example.com/v1.mpd' },
        { id: 'v-bad', url: '' },
      ],
      'ep-7',
    );
    assert.equal(mixed.sources[0]?.corruptVideo, false);
    assert.equal(mixed.sources[1]?.corruptVideo, true);
    assert.equal(mixed.validSources.length, 1);
    assert.equal(errorSpy.mock.callCount(), 0);

    const allBad = markCorruptVideos([{ id: 'v-bad-1', url: '' }], 'ep-8');
    assert.equal(allBad.allCorrupted, true);
    assert.equal(errorSpy.mock.callCount(), 1);
  });

  it('generates symmetrical currentEpisode* and nextEpisode* selectors', () => {
    const state = {
      catalog: {
        currentEpisode: { id: 'ep-10', title: 'Pilot', durationSec: 1400 },
        nextEpisode: { id: 'ep-11', title: 'Arc 2', durationSec: 1450 },
      },
    };
    assert.equal(episodeSelectors.currentEpisodeId?.(state), 'ep-10');
    assert.equal(episodeSelectors.nextEpisodeTitle?.(state), 'Arc 2');
    assert.equal(episodeSelectors.currentEpisodeId?.({}), null);
  });
});

describe('Event-Bus Media Plugins (Unified playback:* Contract)', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let registry: ReturnType<typeof createPluginRegistry>;

  beforeEach(() => {
    eventBus = createEventBus();
    registry = createPluginRegistry({ eventBus });
  });

  afterEach(() => {
    registry.destroyAll();
    mock.restoreAll();
  });

  it('enforces Tier-A TypeError on missing required plugin config', () => {
    assert.throws(() => Reflect.apply(createWatchHistoryPlugin, undefined, [{}]), TypeError);
    assert.throws(() => Reflect.apply(createPlayerAnalyticsPlugin, undefined, [{}]), TypeError);
    assert.throws(() => Reflect.apply(createPlayerQoSPlugin, undefined, [{}]), TypeError);
    assert.throws(() => Reflect.apply(createSkipCuesPlugin, undefined, [{}]), TypeError);
  });

  it('wires WatchHistory, PlayerAnalytics, PlayerQoS, and SkipCues cleanly to live PlaybackEngine events', async () => {
    const warnSpy = mock.method(console, 'warn', () => {});
    const progressReports: Array<{ videoId?: string }> = [];
    const analyticsEvents: Array<{ eventName: string; payload: unknown }> = [];
    const qosEvents: Array<{ name: string; payload: unknown }> = [];

    const watchHistory = createWatchHistoryPlugin({
      reportProgress: async (payload) => {
        progressReports.push(payload);
        return { ok: true };
      },
      intervalMs: 0,
    });
    const analytics = createPlayerAnalyticsPlugin({
      track: (eventName, payload) => analyticsEvents.push({ eventName, payload }),
    });
    const qos = createPlayerQoSPlugin({
      recordMetric: (name, payload) => qosEvents.push({ name, payload }),
    });
    const skipCues = createSkipCuesPlugin({
      fetchSkipCues: async () => [{ label: 'Intro', startSec: 10, endSec: 60 }],
    });

    registry.register(watchHistory);
    registry.register(analytics);
    registry.register(qos);
    registry.register(skipCues);

    assert.equal(await watchHistory.submitProgress(null), null);
    assert.equal(await watchHistory.submitProgress({ checkpoint: 10 }), null);
    assert.equal(
      await Reflect.apply(watchHistory.submitProgress, watchHistory, [{ videoId: 'ep-1', checkpoint: null }]),
      null,
    );
    assert.equal(warnSpy.mock.callCount(), 3);

    const engine = createPlaybackEngine({ eventBus });
    engine.load({
      id: 'ep-99',
      title: 'Unified Flow',
      durationSec: 1200,
      skipSegments: [{ label: 'Intro', startSec: 10, endSec: 60 }],
    });
    engine.seek(25);
    engine.skipActiveSegment();
    engine.pause();
    engine.play();
    engine.sendHeartbeat();
    engine.complete();
    eventBus.emit('playback:stall', { qos: { rebufferCount: 1 } });
    eventBus.emit('ads:impression', { adId: 'ad-1' });
    eventBus.emit('drm:license-updated', { keySystem: 'com.widevine.alpha' });

    const trackedNames = analyticsEvents.map((e) => e.eventName);
    assert.ok(trackedNames.includes('playback:loaded'));
    assert.ok(trackedNames.includes('playback:skip'));
    assert.ok(trackedNames.includes('playback:pause'));
    assert.ok(trackedNames.includes('playback:play'));
    assert.ok(trackedNames.includes('playback:heartbeat'));
    assert.ok(trackedNames.includes('playback:ended'));
    assert.ok(trackedNames.includes('ads:impression'));
    assert.ok(trackedNames.includes('drm:license-updated'));
    assert.equal(qosEvents.length, 1);
    assert.equal(progressReports.length, 1);
    assert.equal(progressReports[0]?.videoId, 'ep-99');
  });

  it('preserves tri-state semantics in createSkipCuesPlugin (undefined -> [] -> null)', async () => {
    const disabledPlugin = createSkipCuesPlugin({
      fetchSkipCues: async () => [{ startSec: 10, endSec: 40 }],
    });
    assert.equal(disabledPlugin.getSkipCues(), undefined);
    assert.deepEqual(await disabledPlugin.loadSkipCues({ id: 'ep-1', durationSec: 300 }, false), []);

    const failingPlugin = createSkipCuesPlugin({
      fetchSkipCues: async () => {
        throw new Error('503');
      },
    });
    assert.equal(await failingPlugin.loadSkipCues({ id: 'ep-2', durationSec: 300 }, true), null);
  });

  it('runs catalogWatchers transitions and cleans up cleanly on destroy', () => {
    const store = createReactiveStore({
      initialState: createDefaultClientState(),
      eventBus,
    });
    const dispatched: Array<{ type: string; payload: unknown }> = [];
    const watchers = setCatalogWatchers({
      subscribe: store.subscribe,
      getState: store.getState,
      dispatch: (type, payload) => dispatched.push({ type, payload }),
    });

    watchers.install();
    store.dispatch('STATE/PATCH', { selectedItemId: 'ep-42' });
    watchers.destroy();
    store.dispatch('STATE/PATCH', { selectedItemId: 'ep-99' });

    assert.deepEqual(dispatched, [
      {
        type: 'CATALOG/FETCH_EPISODE',
        payload: { contentId: 'ep-42', episodeToGet: 'currentEpisode' },
      },
    ]);
  });
});
