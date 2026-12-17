import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createVideoElementDriver } from '@openwebclient/media-shaka/driver/index';
import { createShakaEngineAdapter } from '@openwebclient/media-shaka/shaka/index';

function createMockVideoElement() {
  const listeners = new Map<string, (ev?: unknown) => void>();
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
    addEventListener(name: string, fn: (ev: unknown) => void) {
      listeners.set(name, fn);
    },
    removeEventListener(name: string) {
      listeners.delete(name);
    },
    trigger(name: string) {
      listeners.get(name)?.();
    },
    load() {},
    play: async () => undefined,
  };
}

describe('createVideoElementDriver & QoS Gap Recovery', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let videoEl: ReturnType<typeof createMockVideoElement>;
  let sut: ReturnType<typeof createVideoElementDriver>;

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
          reduceVideoMemory: true,
          legacyDeviceCompatibility: false,
          adVideoFormats: ['video/mp4'],
          adVideoMaxResolution: 1080,
          adVideoMaxBitrate: 4000,
          drmSystems: ['com.widevine.alpha'],
        },
      },
      eventBus,
      useShakaByDefault: false,
    });
  });

  it('recovers micro-gaps on waiting and emits canonical playback:gap-jumped / playback:stall / playback:recovered', async () => {
    const seen: string[] = [];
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
    const events: Array<[string, unknown]> = [];
    eventBus.on('playback:bitrate-changed', (ev) => {
      const height = ev && typeof ev === 'object' ? Reflect.get(ev, 'height') : undefined;
      events.push(['abr', height]);
    });
    eventBus.on('playback:error', (ev) => {
      const code = ev && typeof ev === 'object' ? Reflect.get(ev, 'code') : undefined;
      events.push(['err', code]);
    });

    const listeners = new Map<string, (ev?: unknown) => void>();
    let destroyed = false;
    class FakeShakaPlayer {
      static isBrowserSupported() {
        return true;
      }
      async attach() {}
      configure() {}
      async load() {}
      addEventListener(name: string, fn: (ev: unknown) => void) {
        listeners.set(name, fn);
      }
      removeEventListener(name: string) {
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
    assert.deepEqual(adapter.getAudioLanguages?.(), ['en', 'ja']);
    assert.deepEqual(events, [
      ['abr', 1080],
      ['err', 3016],
    ]);

    await adapter.destroy?.();
    assert.equal(destroyed, true);
  });
});
