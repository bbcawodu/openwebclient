import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { SbcQosHud } from '../../../../dist-lib/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.mjs';

describe('SbcQosHud DirectPlay & Transcode Diagnostics', () => {
  it('should render DirectPlay badge, container/video/audio codecs, and ASS renderer without transcode reason', () => {
    const { root } = mountComponent(SbcQosHud, {
      props: {
        metrics: {
          playMethod: 'DirectPlay',
          container: 'mkv',
          videoCodec: 'hevc',
          audioCodec: 'flac',
          subtitleRenderer: 'JASSUB (ASS)',
          bitrateKbps: 18400,
          bufferSec: 12.5,
        },
      },
    });
    const html = root.innerHTML;
    assert.ok(html.includes('DirectPlay'));
    assert.ok(html.includes('mkv / hevc / flac'));
    assert.ok(html.includes('JASSUB (ASS)'));
    assert.equal(html.includes('Why Transcoding'), false);
  });

  it('should surface exact TranscodeReasons when server forces transcoding', () => {
    const { root } = mountComponent(SbcQosHud, {
      props: {
        metrics: {
          playMethod: 'Transcode',
          transcodeReasons: ['VideoCodecNotSupported', 'AudioCodecNotSupported'],
          container: 'mkv',
          videoCodec: 'av1',
          audioCodec: 'truehd',
        },
      },
    });
    const html = root.innerHTML;
    assert.ok(html.includes('Transcode'));
    assert.ok(html.includes('Why Transcoding'));
    assert.ok(html.includes('VideoCodecNotSupported, AudioCodecNotSupported'));
  });
});
