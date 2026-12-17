import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  SbcContentDetails,
  SbcServerSwitcher,
  SbcVideoPlayer,
  enrichJellyfinItem,
} from '../../../../dist-lib/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

describe('Milestone 2 — Jellyfin Artwork, Seasons/Episodes, QuickConnect & Auto-Skip', () => {
  it('should enrich raw Jellyfin items with Primary/Backdrop artwork URLs, episode numbering, and watched progress', () => {
    const rawItem = {
      Id: 'ep-01',
      Name: 'Golden Experience',
      Type: 'Episode',
      SeriesId: 'series-jojo',
      IndexNumber: 1,
      ParentIndexNumber: 5,
      RunTimeTicks: 14_400_000_000,
      ImageTags: { Primary: 'tag123' },
      BackdropImageTags: ['bd999'],
      UserData: { Played: false, PlayedPercentage: 42.4 },
    };
    const item = enrichJellyfinItem('https://jellyfin.home.arpa:8096', rawItem);

    assert.equal(
      item.posterUrl,
      'https://jellyfin.home.arpa:8096/Items/ep-01/Images/Primary?fillWidth=480&quality=90&tag=tag123',
    );
    assert.equal(
      item.backdropUrl,
      'https://jellyfin.home.arpa:8096/Items/ep-01/Images/Backdrop/0?fillWidth=1280&quality=88&tag=bd999',
    );
    assert.equal(item.episodeNumber, 1);
    assert.equal(item.seasonNumber, 5);
    assert.equal(item.progressPct, 42);
    assert.equal(item.watched, false);
  });

  it('should render season tabs and episode progress bars in SbcContentDetails and emit sbc-select-season', () => {
    const { el, root, dispatched } = mountComponent(SbcContentDetails);
    el.item = {
      id: 'anime-1',
      title: 'Orbital Vanguard',
      posterUrl: 'https://jf.local/Items/anime-1/Images/Primary',
      seasons: [
        { id: 's1', title: 'Season 1' },
        { id: 's2', title: 'Season 2' },
      ],
      activeSeasonId: 's1',
      episodes: [
        { id: 'e1', title: 'Episode 1', episodeNumber: 1, watched: true, progressPct: 100 },
        { id: 'e2', title: 'Episode 2', episodeNumber: 2, watched: false, progressPct: 55 },
      ],
    };

    assert.ok(root.innerHTML.includes('Season 2'));
    assert.ok(root.innerHTML.includes('✓ Watched'));
    root.querySelector('button[data-season="s2"]')?.click();
    assert.equal(dispatched.at(-1)?.type, 'sbc-select-season');
    assert.equal(dispatched.at(-1)?.detail.seasonId, 's2');
  });

  it('should emit password and QuickConnect authentication events from SbcServerSwitcher', () => {
    const { el, root, dispatched } = mountComponent(SbcServerSwitcher);
    el.servers = [{ id: 'jf-1', name: 'Home Anime Server', url: 'https://jf.local:8096', version: '10.10.3' }];
    el.activeServerId = 'jf-1';
    el.quickConnectState = { code: '482910', secret: 'sec-xyz' };

    assert.ok(root.innerHTML.includes('482910'));
    root.querySelector('#btn-qc-start')?.click();
    assert.equal(dispatched.at(-1)?.type, 'sbc-server-auth');
    assert.equal(dispatched.at(-1)?.detail.mode, 'quick-connect-start');

    root.querySelector('#btn-qc-poll')?.click();
    assert.equal(dispatched.at(-1)?.detail.mode, 'quick-connect-poll');
    assert.equal(dispatched.at(-1)?.detail.secret, 'sec-xyz');
  });

  it('should activate MediaSegments skip button and auto-skip intros when enabled in SbcVideoPlayer', async () => {
    const { el, dispatched } = mountComponent(SbcVideoPlayer);
    el._driver = {
      async loadStream(args: { streamUrl: string }) {
        return { activeEngine: 'native-html5', streamUrl: args.streamUrl, adapter: null };
      },
      getActiveAdapter: () => null,
      getQos: () => ({
        startupTimeMs: null,
        rebufferCount: 0,
        rebufferDurationMs: 0,
        gapJumpCount: 0,
        activeEngine: 'native-html5',
      }),
      setRate: (rate: number) => rate,
      selectAudioTrack() {},
      selectTextTrack() {},
      requestPictureInPicture: async () => false,
      destroy() {},
    };

    await el.loadMedia({
      streamUrl: 'https://cdn.example.com/anime-ep1.mp4',
      skipSegments: [{ label: 'Skip Intro', startSec: 15, endSec: 105 }],
      autoSkipIntros: false,
    });

    assert.ok(el._els);
    const video = el._els.video;
    video.currentTime = 30;
    Reflect.apply(video.dispatchEvent, video, [{ type: 'timeupdate' }]);
    assert.equal(el._state.activeSkipSegment?.label, 'Skip Intro');

    el._els.btnSkip.click();
    assert.equal(video.currentTime, 105);

    el.autoSkipIntros = true;
    video.currentTime = 20;
    Reflect.apply(video.dispatchEvent, video, [{ type: 'timeupdate' }]);
    assert.equal(video.currentTime, 105);
    assert.ok(dispatched.some((e) => e.type === 'sbc-auto-skip'));
  });
});
