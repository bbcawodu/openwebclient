import assert from 'node:assert/strict';
import test from 'node:test';
import { createEventBus } from '../../core/eventBus.js';
import { createPluginRegistry } from '../../core/pluginRegistry.js';
import {
  createEpisodeSelectors,
  createPlayerAnalyticsPlugin,
  createPlayerQoSPlugin,
  createSkipCuesPlugin,
  createWatchHistoryPlugin,
  episodeSelectors,
  markCorruptVideos,
  setCatalogWatchers,
} from '../index.js';
import {
  mockPlayerContent,
  mockVideoSource,
} from '../__fixtures__/playerContent.fixtures.js';

test('markCorruptVideos quarantines malformed sources without crashing playback', () => {
  const valid = mockVideoSource({ id: 'ok' });
  const badUrl = mockVideoSource({ id: 'bad-url', url: '' });
  const errorSrc = mockVideoSource({ id: 'err', errorName: 'DRM_ERROR' });

  const mixed = markCorruptVideos([valid, badUrl, errorSrc], 'ep-7');
  assert.equal(mixed.allCorrupted, false);
  assert.equal(mixed.validSources.length, 1);
  assert.equal(mixed.sources[1].corruptVideo, true);
  assert.equal(mixed.sources[2].corruptVideo, true);

  const allBad = markCorruptVideos([badUrl, errorSrc], 'ep-8');
  assert.equal(allBad.allCorrupted, true);
  assert.equal(allBad.validSources.length, 0);
});

test('createEpisodeSelectors generates symmetrical currentEpisode* and nextEpisode* selectors', () => {
  const state = {
    catalog: {
      currentEpisode: mockPlayerContent({ id: 'ep-1', title: 'First' }),
      nextEpisode: mockPlayerContent({ id: 'ep-2', title: 'Second' }),
    },
  };

  assert.equal(episodeSelectors.currentEpisodeId(state), 'ep-1');
  assert.equal(episodeSelectors.currentEpisodeTitle(state), 'First');
  assert.equal(episodeSelectors.nextEpisodeId(state), 'ep-2');
  assert.equal(episodeSelectors.nextEpisodeTitle(state), 'Second');

  const custom = createEpisodeSelectors('featuredEpisode');
  assert.equal(typeof custom.featuredEpisodeId, 'function');
  assert.equal(custom.featuredEpisodeId({}), null);
});

test('media plugins enforce Tier-A TypeError on missing config and Tier-B safe guards at runtime', async () => {
  assert.throws(() => createWatchHistoryPlugin({}), TypeError);
  assert.throws(() => createPlayerAnalyticsPlugin({}), TypeError);
  assert.throws(() => createPlayerQoSPlugin({}), TypeError);
  assert.throws(() => createSkipCuesPlugin({}), TypeError);

  const reported = [];
  const bus = createEventBus();
  const registry = createPluginRegistry({ eventBus: bus });

  const sut = createWatchHistoryPlugin({
    reportProgress: async (payload) => {
      reported.push(payload);
    },
    intervalMs: 0,
  });

  registry.register(sut);
  assert.equal(await sut.submitProgress(null), null);
  assert.equal(await sut.submitProgress({ checkpoint: 10 }), null);
  assert.equal(await sut.submitProgress({ videoId: 'ep-1', checkpoint: NaN }), null);

  await sut.submitProgress({ videoId: 'ep-1', checkpoint: 42.7 });
  await sut.submitProgress({ videoId: 'ep-1', checkpoint: 42.9 }); // deduped same floored second
  assert.equal(reported.length, 1);
  assert.equal(reported[0].checkpointSec, 42);
  registry.destroyAll();
});

test('createSkipCuesPlugin preserves tri-state semantics (undefined -> [] -> null)', async () => {
  let shouldThrow = false;
  const sut = createSkipCuesPlugin({
    fetchSkipCues: async () => {
      if (shouldThrow) throw new Error('network down');
      return [
        { type: 'intro', startSec: 10, endSec: 95 },
        { type: 'invalid-past-end', startSec: 1400, endSec: 2000 },
      ];
    },
  });

  assert.equal(sut.getSkipCues(), undefined);

  const disabled = await sut.loadSkipCues(mockPlayerContent(), false);
  assert.deepEqual(disabled, []);

  const valid = await sut.loadSkipCues(mockPlayerContent({ durationSec: 1440 }), true);
  assert.equal(valid.length, 1);
  assert.equal(valid[0].type, 'intro');

  shouldThrow = true;
  const failed = await sut.loadSkipCues(mockPlayerContent(), true);
  assert.equal(failed, null);
});

test('setCatalogWatchers dispatches guarded transitions and cleans up on destroy', () => {
  assert.throws(() => setCatalogWatchers({}), TypeError);

  const listeners = new Set();
  const dispatches = [];
  let state = { route: { params: { episodeId: 'ep-99' } }, userReady: true };
  const context = {
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getState: () => state,
    dispatch: (type, payload) => dispatches.push({ type, payload }),
  };

  const sut = setCatalogWatchers(context);
  sut.install();
  assert.equal(dispatches.length, 1);
  assert.equal(dispatches[0].type, 'CATALOG/FETCH_EPISODE');

  state = { ...state, catalog: { currentEpisode: { id: 'ep-99' } } };
  for (const fn of listeners) fn(state);
  assert.equal(dispatches.length, 2);
  assert.equal(dispatches[1].type, 'CATALOG/FETCH_VIDEOS');

  sut.destroy();
  assert.equal(listeners.size, 0);
});
