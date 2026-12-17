import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { SbcSourceLauncher } from '../../../../dist-lib/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.mjs';

describe('SbcSourceLauncher (VLC-in-Browser Local & Network Media)', () => {
  it('should queue local files with paired subtitles, load blob URLs natively, and revoke object URLs on clear', async () => {
    const created = [];
    const revoked = [];
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;

    URL.createObjectURL = (f) => {
      const u = `blob:https://openclient.local/${f.name}`;
      created.push(u);
      return u;
    };
    URL.revokeObjectURL = (u) => revoked.push(u);

    try {
      const { el, root } = mountComponent(SbcSourceLauncher);
      const fakePlayer = root.querySelector('#source-player');
      let loadedOpts = null;
      fakePlayer.loadMedia = async (opts) => {
        loadedOpts = opts;
        return { activeEngine: 'native-html5', streamUrl: opts.streamUrl };
      };
      fakePlayer.stop = () => {};

      const mockSub = { name: 'anime.vtt', size: 64, type: 'text/vtt', text: async () => 'WEBVTT\n\n00:00:00.000 --> 00:00:05.000\nSub line' };
      const mockVid = { name: 'episode01.mp4', size: 4_200_000, type: 'video/mp4' };

      await el.addLocalFiles([mockSub, mockVid]);
      assert.equal(el.queue.length, 1);
      assert.equal(el.queue[0].name, 'episode01.mp4');
      assert.equal(el.queue[0].subtitleName, 'anime.vtt');
      assert.equal(loadedOpts.streamUrl, 'blob:https://openclient.local/episode01.mp4');
      assert.ok(loadedOpts.subtitlesText.includes('Sub line'));
      assert.equal(root.querySelector('iframe'), null);

      el.clearQueue();
      assert.equal(el.queue.length, 0);
      assert.deepEqual(revoked, created);
    } finally {
      URL.createObjectURL = origCreate;
      URL.revokeObjectURL = origRevoke;
    }
  });
});
