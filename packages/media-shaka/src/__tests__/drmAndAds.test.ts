import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createAdBreakManager } from '@openwebclient/media-core/adBreakManager';
import { createDrmController } from '@openwebclient/media-shaka/drm/index';

describe('createAdBreakManager', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let sut: ReturnType<typeof createAdBreakManager>;

  beforeEach(() => {
    eventBus = createEventBus();
    sut = createAdBreakManager({ eventBus });
  });

  it('tracks VAST quartile beacons, enforces skippableAfterSec, and completes ad pods', () => {
    const fired: string[] = [];
    eventBus.on('ads:impression', () => fired.push('impression'));
    eventBus.on('ads:firstQuartile', () => fired.push('q1'));
    eventBus.on('ads:midpoint', () => fired.push('mid'));
    eventBus.on('ads:thirdQuartile', () => fired.push('q3'));
    eventBus.on('ads:complete', () => fired.push('complete'));
    eventBus.on('ads:pod-complete', () => fired.push('pod-complete'));

    sut.startPod({
      id: 'pod-1',
      ads: [{ id: 'ad-1', durationSec: 20, skippableAfterSec: 5 }],
    });
    assert.equal(sut.getState().canSkip, false);

    sut.advance(5);
    assert.equal(sut.getState().canSkip, true);
    sut.advance(5);
    sut.advance(5);
    sut.advance(5);

    assert.deepEqual(fired, ['impression', 'q1', 'mid', 'q3', 'complete', 'pod-complete']);
  });
});

describe('createDrmController', () => {
  it('negotiates fallback key systems and selects configured robustness', async () => {
    const eventBus = createEventBus();
    const events: string[] = [];
    eventBus.on('drm:system-selected', (ev) => {
      const keySystem = ev && typeof ev === 'object' ? Reflect.get(ev, 'keySystem') : undefined;
      if (typeof keySystem === 'string') events.push(keySystem);
    });

    const sut = createDrmController({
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
          drmSystems: ['com.microsoft.playready', 'com.widevine.alpha'],
        },
      },
      eventBus,
      navigatorImpl: {
        requestMediaKeySystemAccess: async (system) => {
          if (system === 'com.widevine.alpha') {
            return {
              createMediaKeys: async () => ({
                createSession: () => {
                  throw new Error('unused in probe test');
                },
              }),
            };
          }
          throw new Error('unsupported');
        },
      },
    });

    const negotiated = await sut.probeSupportedKeySystem({
      preferredSystems: ['com.microsoft.playready', 'com.widevine.alpha'],
    });
    assert.equal(negotiated.supported, true);
    assert.equal(negotiated.keySystem, 'com.widevine.alpha');
    assert.deepEqual(events, ['com.widevine.alpha']);
  });
});
