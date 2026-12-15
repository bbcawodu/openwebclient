import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '../../../dist-lib/core/eventBus.js';
import { createDefaultClientState, createReactiveStore } from '../../../dist-lib/core/store/index.js';
import { createPlaybackEngine } from '../../../dist-lib/media/playback/index.js';

describe('createPlaybackEngine', () => {
  let eventBus;
  let store;
  let sut;

  beforeEach(() => {
    eventBus = createEventBus();
    store = createReactiveStore({
      initialState: createDefaultClientState(),
      eventBus,
    });
    sut = createPlaybackEngine({
      deviceContext: { playbackProfile: { maxBitrateKbps: 8000 } },
      eventBus,
      store,
      maxConcurrentStreams: 2,
    });
  });

  it('loads items, enforces concurrency limits, and syncs playhead to store', () => {
    const blocked = sut.load({ id: 'm1', durationSec: 600 }, { activeStreams: 3 });
    assert.equal(blocked.status, 'error');

    const loaded = sut.load(
      {
        id: 'm1',
        title: 'Demo',
        durationSec: 600,
        skipSegments: [{ label: 'Intro', startSec: 15, endSec: 75 }],
      },
      { upNextItem: { id: 'm2', title: 'Next' } },
    );
    assert.equal(loaded.status, 'playing');
    assert.equal(store.getState().playhead.itemId, 'm1');
  });

  it('handles seek, skipActiveSegment, ad-break seek lock, up-next countdown, and stop()', () => {
    const events = [];
    eventBus.on('playback:skip', () => events.push('skip'));
    eventBus.on('playback:stopped', () => events.push('stopped'));

    sut.load(
      {
        id: 'ep-1',
        durationSec: 100,
        skipSegments: [{ label: 'Intro', startSec: 10, endSec: 40 }],
      },
      { upNextItem: { id: 'ep-2', title: 'Ep 2' } },
    );

    const inIntro = sut.seek(20);
    assert.equal(inIntro.activeSkipSegment.label, 'Intro');

    const afterSkip = sut.skipActiveSegment();
    assert.equal(afterSkip.positionSec, 40);

    sut.startAdBreak({ id: 'ad-1' });
    const blockedSeek = sut.seek(80);
    assert.equal(blockedSeek.positionSec, 40);
    sut.endAdBreak();

    const nearEnd = sut.seek(92);
    assert.equal(nearEnd.upNextCountdownSec, 8);

    const stopped = sut.stop();
    assert.equal(stopped.status, 'idle');
    assert.deepEqual(events, ['skip', 'stopped']);
  });

  it('clamps playback rate and updates audio, subtitle, and subtitleStyle state', () => {
    assert.equal(sut.setPlaybackRate(5).playbackRate, 2);
    assert.equal(sut.setPlaybackRate(0.1).playbackRate, 0.5);
    assert.equal(sut.setAudioTrack('ja-JP').audioTrack, 'ja-JP');
    assert.equal(sut.setSubtitleTrack('en-US').subtitleTrack, 'en-US');
    assert.equal(sut.setSubtitleStyle({ fontSizePx: 28 }).subtitleStyle.fontSizePx, 28);
  });
});
