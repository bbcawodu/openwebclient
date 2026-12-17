import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AdaptiveStreamEngine } from '@openwebclient/media-shaka/driver/index';
import {
  NATIVE_HTML5_STREAM_ENGINE,
  attachStreamToVideo,
  createShakaStreamEngine,
  createStreamEngineRegistry,
  isAdaptiveManifestUrl,
} from '../../../../dist-lib/index.js';

describe('AdaptiveStreamEngine & StreamEngineRegistry (Vendor-Neutral Transport Boundary)', () => {
  describe('isAdaptiveManifestUrl', () => {
    it('should detect DASH and HLS manifests by format or extension', () => {
      assert.equal(isAdaptiveManifestUrl('https://cdn.example/live.m3u8'), true);
      assert.equal(isAdaptiveManifestUrl('https://cdn.example/vod.mpd?token=1'), true);
      assert.equal(isAdaptiveManifestUrl('https://cdn.example/stream', 'dash'), true);
      assert.equal(isAdaptiveManifestUrl('https://cdn.example/clip.mp4', 'direct'), false);
    });
  });

  describe('createStreamEngineRegistry', () => {
    it('should reject registering an engine with an empty id', () => {
      const registry = createStreamEngineRegistry();
      assert.throws(() => registry.register({ id: '', canHandle: () => true, attach: () => null }), TypeError);
    });

    it('should select the highest-priority matching engine and replace existing engines by id', async () => {
      const calls: string[] = [];
      const customEngine: AdaptiveStreamEngine = {
        id: 'custom-hls',
        canHandle: ({ format }) => format === 'hls',
        attach: async () => {
          calls.push('first');
          return { destroy: () => {} };
        },
      };
      const replacementEngine: AdaptiveStreamEngine = {
        id: 'custom-hls',
        canHandle: ({ format }) => format === 'hls',
        attach: async () => {
          calls.push('replacement');
          return { destroy: () => {} };
        },
      };

      const registry = createStreamEngineRegistry([customEngine]);
      registry.register(replacementEngine);

      assert.deepEqual(registry.listEngines(), ['custom-hls', 'native-html5']);
      assert.equal(registry.selectEngine({ streamUrl: 'a.m3u8', format: 'hls' }).id, 'custom-hls');
      assert.equal(registry.selectEngine({ streamUrl: 'a.mp4', format: 'direct' }).id, NATIVE_HTML5_STREAM_ENGINE.id);

      const video = { src: '', currentTime: 0, duration: 0, playbackRate: 1, load() {} };
      const attached = await registry.attachStream({ videoElement: video, streamUrl: 'a.m3u8', format: 'hls', profile: {} });
      assert.equal(attached.activeEngine, 'custom-hls');
      assert.deepEqual(calls, ['replacement']);
    });

    it('should fall back deterministically to native-html5 when a matching adaptive engine throws', async () => {
      let loaded = false;
      const video = { src: '', currentTime: 0, duration: 0, playbackRate: 1, load() { loaded = true; } };
      const failingShaka: AdaptiveStreamEngine = Reflect.apply(createShakaStreamEngine, undefined, [{ shakaModule: {} }]);

      const attached = await attachStreamToVideo({
        videoElement: video,
        streamUrl: 'https://cdn.example/master.mpd',
        format: 'dash',
        profile: {},
        engines: [failingShaka],
      });

      assert.equal(attached.activeEngine, 'native-html5');
      assert.equal(attached.adapter, null);
      assert.equal(video.src, 'https://cdn.example/master.mpd');
      assert.equal(loaded, true);
    });
  });
});
