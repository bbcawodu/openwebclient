import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createInMemoryBackendAdapter } from '../../../../dist-lib/backend/index.js';
import { createEventBus } from '@openwebclient/core/eventBus';
import {
  buildBifBuffer,
  createAudioQueue,
  createCastController,
  createDownloadManager,
  createSyncPlayController,
  createTrickplayIndex,
  getActiveCues,
  parseBif,
  parseSubtitles,
} from '../../../../dist-lib/media/index.js';

describe('parseBif & buildBifBuffer', () => {
  it('round-trips binary BIF trickplay frames and rejects invalid headers', () => {
    const bin = buildBifBuffer([
      { timestampIndex: 0, data: new Uint8Array([0xff, 0xd8, 0x01]) },
      { timestampIndex: 10, data: new Uint8Array([0xff, 0xd8, 0x02]) },
    ]);
    const parsed = parseBif(bin);
    assert.equal(parsed.imageCount, 2);
    assert.equal(parsed.getFrameAt(12)?.data[2], 0x02);
    assert.throws(() => parseBif(new Uint8Array([1, 2, 3, 4])), /BIF/);
  });
});

describe('parseSubtitles & getActiveCues', () => {
  it('parses WebVTT and SRT, strips XSS markup, and resolves active cues by time', () => {
    const vtt = `WEBVTT\n\n00:00:01.000 --> 00:00:04.000\n<script>alert(1)</script>Hello <b>World</b>`;
    const cues = parseSubtitles(vtt, 'vtt');
    assert.equal(cues.length, 1);
    assert.equal(cues[0]?.text.includes('<script>'), false);
    assert.equal(getActiveCues(cues, 2.5)[0]?.text.includes('Hello'), true);
    assert.equal(getActiveCues(cues, 9.0).length, 0);
  });
});

describe('Ecosystem Media Controllers (AudioQueue, SyncPlay, Downloads, Cast, Trickplay)', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let backend: ReturnType<typeof createInMemoryBackendAdapter>;

  beforeEach(() => {
    eventBus = createEventBus();
    backend = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
  });

  it('drives AudioQueue playback, next/prev, shuffle, and repeat modes', () => {
    const sut = createAudioQueue({ eventBus });
    sut.enqueue({ id: 't1', title: 'Track 1' }, { playNow: true });
    sut.enqueue({ id: 't2', title: 'Track 2' });

    assert.equal(sut.getState().currentTrack?.id, 't1');
    assert.equal(sut.next().currentTrack?.id, 't2');
    assert.equal(sut.prev().currentTrack?.id, 't1');
    assert.equal(sut.toggleShuffle().shuffle, true);
    assert.equal(sut.cycleRepeat().repeat, 'all');
  });

  it('drives SyncPlay, DownloadManager, CastController, and TrickplayIndex', async () => {
    const syncPlay = createSyncPlayController({ backend, eventBus });
    await syncPlay.createGroup('Watch Room');
    assert.equal(syncPlay.getState().activeGroup?.name, 'Watch Room');
    await syncPlay.sendCommand('pause');
    await syncPlay.leaveGroup();
    assert.equal(syncPlay.getState().activeGroup, null);

    const downloads = createDownloadManager({ backend, eventBus });
    await downloads.queueDownload({ id: 'dl-1', title: 'Offline Doc' });
    assert.equal(downloads.list().length, 1);
    downloads.removeDownload('dl-1');
    assert.equal(downloads.list().length, 0);

    const cast = createCastController({ backend, eventBus });
    const sessions = await cast.discoverSessions();
    assert.ok(sessions.length >= 1);
    const firstSessionId = sessions[0]?.id;
    assert.equal(typeof firstSessionId, 'string');
    cast.selectTarget(typeof firstSessionId === 'string' ? firstSessionId : null);
    const cmd = await cast.sendCommand('Pause');
    assert.ok(cmd);

    const trick = createTrickplayIndex([
      { startSec: 0, endSec: 10, url: '/thumb-0.jpg' },
      { startSec: 10, endSec: 20, url: '/thumb-1.jpg' },
    ]);
    assert.equal(trick.getThumbnailAt(15)?.url, '/thumb-1.jpg');
  });
});
