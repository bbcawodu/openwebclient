import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '../../../dist-lib/core/eventBus.js';
import { createAdBreakManager } from '../../../dist-lib/media/adBreakManager.js';
import { createDrmController } from '../../../dist-lib/media/drm/index.js';

describe('createAdBreakManager', () => {
  let eventBus;
  let sut;

  beforeEach(() => {
    eventBus = createEventBus();
    sut = createAdBreakManager({ eventBus });
  });

  it('tracks VAST quartile beacons, enforces skippableAfterSec, and completes ad pods', () => {
    const fired = [];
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
    const events = [];
    eventBus.on('drm:system-selected', (ev) => events.push(ev.keySystem));

    const sut = createDrmController({
      deviceContext: { targetId: 'tizen-tv', clientClass: 'smart-tv' },
      eventBus,
      navigatorImpl: {
        requestMediaKeySystemAccess: async (system) => {
          if (system === 'com.widevine.alpha') {
            return { keySystem: system, createMediaKeys: async () => ({}) };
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
