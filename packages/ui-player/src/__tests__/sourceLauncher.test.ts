import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { SbcSourceLauncher } from '../../../../dist-lib/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

describe('SbcSourceLauncher (VLC-in-Browser Local & Network Media)', () => {
  it('should queue local files with paired subtitles, load blob URLs natively, and revoke object URLs on clear', async () => {
    const created: string[] = [];
    const revoked: string[] = [];
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;

    URL.createObjectURL = (f: Blob | MediaSource): string => {
      const name = 'name' in f && typeof f.name === 'string' ? f.name : 'blob';
      const u = `blob:https://openclient.local/${name}`;
      created.push(u);
      return u;
    };
    URL.revokeObjectURL = (u: string): void => {
      revoked.push(u);
    };

    try {
      const { el, root } = mountComponent(SbcSourceLauncher);
      const fakePlayer = root.querySelector('#source-player');
      assert.ok(fakePlayer);
      const loadedHistory: Array<{ streamUrl?: string; subtitlesText?: string }> = [];
      Reflect.set(fakePlayer, 'loadMedia', async (opts: { streamUrl?: string; subtitlesText?: string }) => {
        loadedHistory.push(opts);
        return { activeEngine: 'native-html5', streamUrl: opts.streamUrl };
      });
      Reflect.set(fakePlayer, 'stop', () => {});

      const mockSub = { name: 'anime.vtt', size: 64, type: 'text/vtt', text: async () => 'WEBVTT\n\n00:00:00.000 --> 00:00:05.000\nSub line' };
      const mockVid = { name: 'episode01.mp4', size: 4_200_000, type: 'video/mp4' };

      await Reflect.apply(el.addLocalFiles, el, [[mockSub, mockVid]]);
      assert.equal(el.queue.length, 1);
      assert.equal(el.queue[0]?.name, 'episode01.mp4');
      assert.equal(el.queue[0]?.subtitleName, 'anime.vtt');
      const loadedOpts = loadedHistory[0];
      assert.ok(loadedOpts);
      assert.equal(loadedOpts.streamUrl, 'blob:https://openclient.local/episode01.mp4');
      assert.ok(loadedOpts.subtitlesText?.includes('Sub line'));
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
