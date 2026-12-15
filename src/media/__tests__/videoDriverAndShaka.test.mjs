import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '../../../dist-lib/core/eventBus.js';
import { createVideoElementDriver } from '../../../dist-lib/media/driver/index.js';
import { createShakaEngineAdapter } from '../../../dist-lib/media/shaka/index.js';

function createMockVideoElement() {
  const listeners = new Map();
  return {
    currentTime: 0,
    duration: 120,
    playbackRate: 1,
    src: '',
    buffered: {
      length: 1,
      start: () => 0.4,
      end: () => 25,
    },
    addEventListener(name, fn) {
      listeners.set(name, fn);
    },
    removeEventListener(name) {
      listeners.delete(name);
    },
    trigger(name) {
      listeners.get(name)?.();
    },
    load() {},
    play: async () => undefined,
  };
}

describe('createVideoElementDriver & QoS Gap Recovery', () => {
  let eventBus;
  let videoEl;
  let sut;

  beforeEach(() => {
    eventBus = createEventBus();
    videoEl = createMockVideoElement();
    sut = createVideoElementDriver({
      videoElement: videoEl,
      deviceContext: {
        playbackProfile: {
          maxBitrateKbps: 6000,
          bufferGoalSec: 15,
          gapJumpToleranceSec: 0.8,
          lowMemoryMode: true,
        },
      },
      eventBus,
      useShakaByDefault: false,
    });
  });

  it('recovers micro-gaps on waiting and emits canonical playback:gap-jumped / playback:stall / playback:recovered', async () => {
    const seen = [];
    eventBus.on('playback:gap-jumped', () => seen.push('gap'));
    eventBus.on('playback:stall', () => seen.push('stall'));
    eventBus.on('playback:recovered', () => seen.push('recovered'));

    await sut.loadStream({ streamUrl: 'https://cdn.example.com/a.mp4', format: 'direct' });
    videoEl.currentTime = 0;
    videoEl.trigger('waiting');
    assert.ok(videoEl.currentTime >= 0.4);
    assert.equal(sut.getQos().gapJumpCount, 1);

    // Now no recoverable gap -> records stall & recovery
    videoEl.buffered = { length: 0, start: () => 0, end: () => 0 };
    videoEl.trigger('waiting');
    videoEl.trigger('playing');

    assert.equal(sut.getQos().rebufferCount, 1);
    assert.deepEqual(seen, ['gap', 'stall', 'recovered']);
    sut.destroy();
  });
});

describe('createShakaEngineAdapter', () => {
  it('configures Shaka ABR/DRM, emits playback:bitrate-changed & playback:error, and cleans up on destroy', async () => {
    const eventBus = createEventBus();
    const events = [];
    eventBus.on('playback:bitrate-changed', (ev) => events.push(['abr', ev.height]));
    eventBus.on('playback:error', (ev) => events.push(['err', ev.code]));

    const listeners = new Map();
    let destroyed = false;
    class FakeShakaPlayer {
      static isBrowserSupported() {
        return true;
      }
      async attach() {}
      configure() {}
      async load() {}
      addEventListener(name, fn) {
        listeners.set(name, fn);
      }
      removeEventListener(name) {
        listeners.delete(name);
      }
      getVariantTracks() {
        return [{ active: true, height: 1080, bandwidth: 4500000, videoCodec: 'avc1' }];
      }
      getAudioLanguages() {
        return ['en', 'ja'];
      }
      async destroy() {
        destroyed = true;
      }
    }

    const adapter = await createShakaEngineAdapter({
      videoElement: createMockVideoElement(),
      streamUrl: 'https://cdn.example.com/stream.mpd',
      shakaModule: { Player: FakeShakaPlayer },
      eventBus,
    });

    listeners.get('adaptation')?.();
    listeners.get('error')?.({ detail: { code: 3016, message: 'Decode failed' } });
    assert.deepEqual(adapter.getAudioLanguages(), ['en', 'ja']);
    assert.deepEqual(events, [
      ['abr', 1080],
      ['err', 3016],
    ]);

    await adapter.destroy();
    assert.equal(destroyed, true);
  });
});
