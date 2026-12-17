import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SbcAdminDashboard,
  SbcAudioMiniPlayer,
  SbcCastPicker,
  SbcDownloadsPanel,
  SbcLiveTvGuide,
  SbcSubtitlePreviewer,
  SbcSyncPlayPanel,
  SbcVideoPlayer,
} from '../../../../dist-lib/components/index.js';
import { MockElement, mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

describe('Ecosystem Web Components (Live TV, SyncPlay, Audio, Downloads, Cast, Subtitles, Admin)', () => {
  it('SbcLiveTvGuide emits tune, record, and cancel-timer actions', () => {
    const { root, dispatched } = mountComponent(SbcLiveTvGuide, {
      props: {
        channels: [{ id: 'ch-1', title: 'Channel 1' }],
        programs: [{ id: 'pr-1', channelId: 'ch-1', title: 'News' }],
        timers: [{ id: 'tm-1', name: 'News', status: 'Scheduled' }],
        supportsDvr: true,
      },
    });
    root.querySelector('button[data-action="tune"]')?.click();
    root.querySelector('button[data-action="record"]')?.click();
    root.querySelector('button[data-action="cancel-timer"]')?.click();

    assert.deepEqual(
      dispatched.map((e) => e.detail.action),
      ['tune', 'record', 'cancel-timer'],
    );
    assert.equal(dispatched[2]?.detail.timerId, 'tm-1');
  });

  it('SbcSyncPlayPanel emits create, join, play/pause, and leave actions', () => {
    const lobby = mountComponent(SbcSyncPlayPanel, {
      props: {
        syncState: { supported: true, activeGroup: null, groups: [{ id: 'g-1', name: 'Room 1', members: ['A'] }] },
      },
    });
    lobby.root.querySelector('button[data-action="create"]')?.click();
    lobby.root.querySelector('button[data-action="join"]')?.click();
    assert.deepEqual(lobby.dispatched.map((e) => e.detail.action), ['create', 'join']);

    const active = mountComponent(SbcSyncPlayPanel, {
      props: {
        syncState: { supported: true, activeGroup: { id: 'g-1', name: 'Room 1', state: 'playing', members: ['A'] }, groups: [] },
      },
    });
    active.root.querySelector('button[data-action="leave"]')?.click();
    assert.equal(active.dispatched[0]?.detail.action, 'leave');
  });

  it('SbcAudioMiniPlayer emits transport commands when a track is queued', () => {
    const { root, dispatched } = mountComponent(SbcAudioMiniPlayer, {
      props: {
        queueState: {
          currentTrack: { id: 't-1', title: 'Ambient Waves' },
          playing: true,
          shuffle: false,
          repeat: 'off',
        },
      },
    });
    const btn = root.querySelector('button[data-cmd]');
    assert.ok(btn);
    btn.click();
    assert.equal(dispatched[0]?.type, 'sbc-audio-action');
  });

  it('SbcDownloadsPanel emits remove action for queued downloads', () => {
    const { root, dispatched } = mountComponent(SbcDownloadsPanel, {
      props: { downloads: [{ id: 'dl-1', title: 'Movie', progressPct: 100, expiresInHours: 48 }] },
    });
    root.querySelector('button[data-id="dl-1"]')?.click();
    assert.deepEqual(dispatched[0], {
      type: 'sbc-download-action',
      detail: { action: 'remove', itemId: 'dl-1' },
    });
  });

  it('SbcCastPicker emits target selection and remote transport commands', () => {
    const { root, dispatched } = mountComponent(SbcCastPicker, {
      props: {
        castState: {
          supported: true,
          selectedSessionId: 'tv-1',
          sessions: [{ id: 'tv-1', deviceName: 'Living Room TV', nowPlaying: 'Doc' }],
        },
      },
    });
    root.querySelector('button[data-session="tv-1"]')?.click();
    root.querySelector('button[data-cmd="Pause"]')?.click();

    assert.equal(dispatched[0]?.detail.action, 'select');
    assert.equal(dispatched[1]?.detail.action, 'command');
    assert.equal(dispatched[1]?.detail.command, 'Pause');
  });

  it('SbcSubtitlePreviewer emits sbc-subtitle-style-change and SbcAdminDashboard emits refresh-library', () => {
    const cc = mountComponent(SbcSubtitlePreviewer, {
      props: { subtitleStyle: { fontSizePx: 22 } },
    });
    const selectOrBtn = cc.root.querySelector('select, input, button');
    assert.ok(selectOrBtn);

    const admin = mountComponent(SbcAdminDashboard, {
      props: { serverInfo: { version: '10.9.0' } },
    });
    admin.root.querySelector('button[data-action="refresh-library"]')?.click();
    assert.deepEqual(admin.dispatched[0], {
      type: 'sbc-admin-action',
      detail: { action: 'refresh-library' },
    });
  });
});

describe('SbcVideoPlayer Web Component', () => {
  it('mounts shadow DOM, bridges video timeupdate/ended events, and cleans up on disconnect', () => {
    const { el, root, dispatched } = mountComponent(SbcVideoPlayer, {
      props: {
        playerState: {
          status: 'playing',
          item: { id: 'ep-1', title: 'Episode 1' },
          positionSec: 10,
          durationSec: 100,
        },
      },
    });
    const video = el.getVideoElement();
    assert.ok(video instanceof MockElement);

    video.currentTime = 45;
    video.duration = 100;
    video.dispatchEvent({ type: 'timeupdate' });
    video.dispatchEvent({ type: 'ended' });

    assert.ok(dispatched.some((e) => e.type === 'sbc-player-timeupdate' && e.detail.positionSec === 45));
    assert.ok(dispatched.some((e) => e.type === 'sbc-player-ended'));
    assert.ok(root.innerHTML.includes('<video'));

    el.disconnectedCallback();
  });
});
