import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { FetchLike } from '@openwebclient/backend-contract/httpClient';
import {
  createJellyfinBackendAdapter,
} from '../../../../dist-lib/index.js';

type RouteInit = Parameters<FetchLike>[1];
type RouteHandler = unknown | ((parsed: URL, init: RouteInit) => unknown);

function createMockFetch(routes: Record<string, RouteHandler>) {
  const calls: Array<{ method: string; path: string; query: string }> = [];
  const fetchImpl: FetchLike = async (url, init = {}) => {
    const parsed = new URL(String(url));
    calls.push({ method: init.method || 'GET', path: parsed.pathname, query: parsed.search });
    const handler = routes[`${init.method || 'GET'} ${parsed.pathname}`];
    if (!handler) {
      return { ok: false, status: 404, json: async () => ({ error: 'not found' }), text: async () => 'not found' };
    }
    const payload = typeof handler === 'function' ? handler(parsed, init) : handler;
    return { ok: true, status: 200, json: async () => payload, text: async () => JSON.stringify(payload) };
  };
  return { fetchImpl, calls };
}

describe('Jellyfin 10.10 Playback Metadata, MediaSegments & Anime ASS Assets', () => {
  describe('resolvePlaybackInfo with native /MediaSegments, ASS fonts, and DirectPlay diagnostics', () => {
    it('should return normalized Intro/Outro skip segments, ASS subtitle URL, font attachments, and codec diagnostics', async () => {
      const { fetchImpl } = createMockFetch({
        'POST /Items/anime-ep-1/PlaybackInfo': {
          PlaySessionId: 'ps-anime-1',
          MediaSources: [
            {
              Id: 'src-anime-1',
              Container: 'mkv',
              SupportsDirectPlay: true,
              MediaStreams: [
                { Type: 'Video', Codec: 'hevc', Index: 0 },
                { Type: 'Audio', Codec: 'flac', Language: 'jpn', IsDefault: true, Index: 1 },
                { Type: 'Subtitle', Codec: 'ass', Language: 'eng', IsDefault: true, Index: 2, DeliveryUrl: '/Videos/anime-ep-1/src-anime-1/Subtitles/2/Stream.ass' },
                { Type: 'Attachment', Path: 'NotoSansJP.ttf', DeliveryUrl: '/Videos/anime-ep-1/src-anime-1/Attachments/3' },
              ],
            },
          ],
        },
        'GET /MediaSegments/anime-ep-1': {
          Items: [
            { Type: 'Intro', StartTicks: 900_000_000, EndTicks: 1_800_000_000 },
            { Type: 'Outro', StartTicks: 13_200_000_000, EndTicks: 14_100_000_000 },
          ],
        },
      });

      const adapter = createJellyfinBackendAdapter({ serverUrl: 'https://jf.local', fetchImpl });
      const info = await adapter.playback.resolvePlaybackInfo('anime-ep-1');

      assert.equal(info.playMethod, 'DirectPlay');
      assert.deepEqual(info.transcodeReasons, []);
      assert.equal(info.container, 'mkv');
      assert.equal(info.videoCodec, 'hevc');
      assert.equal(info.audioCodec, 'flac');
      assert.equal(info.assSubtitleUrl, 'https://jf.local/Videos/anime-ep-1/src-anime-1/Subtitles/2/Stream.ass');
      assert.deepEqual(info.fontAttachmentUrls, ['https://jf.local/Videos/anime-ep-1/src-anime-1/Attachments/3']);
      assert.deepEqual(info.skipSegments, [
        { label: 'Skip Intro', startSec: 90, endSec: 180 },
        { label: 'Skip Credits', startSec: 1320, endSec: 1410 },
      ]);
    });
  });

  describe('fallback to intro-skipper plugin and transcode reason extraction', () => {
    it('should fall back to /Episode/{id}/IntroTimestamps and parse TranscodeReasons from TranscodingUrl when MediaSegments is 404', async () => {
      const { fetchImpl } = createMockFetch({
        'POST /Items/ep-legacy/PlaybackInfo': {
          PlaySessionId: 'ps-transcode-1',
          MediaSources: [
            {
              Id: 'src-transcode-1',
              Container: 'mkv',
              SupportsDirectPlay: false,
              SupportsDirectStream: false,
              TranscodingUrl: '/videos/ep-legacy/master.m3u8?TranscodeReasons=VideoCodecNotSupported,AudioCodecNotSupported',
              MediaStreams: [
                { Type: 'Video', Codec: 'av1', Index: 0 },
                { Type: 'Audio', Codec: 'truehd', Language: 'eng', Index: 1 },
              ],
            },
          ],
        },
        'GET /Episode/ep-legacy/IntroTimestamps': {
          IntroStart: 42.4,
          IntroEnd: 131.6,
          CreditsStart: 1380,
          CreditsEnd: 1450,
        },
      });

      const adapter = createJellyfinBackendAdapter({ serverUrl: 'https://jf.local', fetchImpl });
      const info = await adapter.playback.resolvePlaybackInfo('ep-legacy');

      assert.equal(info.playMethod, 'Transcode');
      assert.equal(info.format, 'hls');
      assert.deepEqual(info.transcodeReasons, ['VideoCodecNotSupported', 'AudioCodecNotSupported']);
      assert.equal(info.assSubtitleUrl, null);
      assert.deepEqual(info.skipSegments, [
        { label: 'Skip Intro', startSec: 42, endSec: 132 },
        { label: 'Skip Credits', startSec: 1380, endSec: 1450 },
      ]);
    });
  });
});
