import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createDefaultClientState, createReactiveStore } from '@openwebclient/core/store/index';
import { createPlaybackEngine } from '@openwebclient/media-core/playback/index';

describe('createPlaybackEngine', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let store: ReturnType<typeof createReactiveStore>;
  let sut: ReturnType<typeof createPlaybackEngine>;

  beforeEach(() => {
    eventBus = createEventBus();
    store = createReactiveStore({
      initialState: createDefaultClientState(),
      eventBus,
    });
    sut = createPlaybackEngine({
      deviceContext: {
        playbackProfile: {
          maxBitrateKbps: 8000,
          bufferGoalSec: 20,
          gapJumpToleranceSec: 0.8,
          lowMemoryMode: false,
          reduceVideoMemory: false,
          legacyDeviceCompatibility: false,
          adVideoFormats: ['video/mp4'],
          adVideoMaxResolution: 1080,
          adVideoMaxBitrate: 4000,
          drmSystems: ['com.widevine.alpha'],
        },
      },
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
    const currentState = store.getState();
    const playhead = currentState['playhead'];
    assert.equal(playhead && typeof playhead === 'object' ? Reflect.get(playhead, 'itemId') : undefined, 'm1');
  });

  it('handles seek, skipActiveSegment, ad-break seek lock, up-next countdown, and stop()', () => {
    const events: string[] = [];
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
    assert.equal(inIntro.activeSkipSegment?.label, 'Intro');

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
    const styled: ReturnType<typeof sut.setSubtitleStyle> = Reflect.apply(sut.setSubtitleStyle, sut, [
      { fontSizePx: 28 },
    ]);
    assert.equal(Reflect.get(styled.subtitleStyle, 'fontSizePx'), 28);
  });
});
