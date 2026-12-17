import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  BUILT_IN_THEMES,
  COMPONENT_REGISTRY,
  SbcBookReader,
  SbcMetadataEditor,
  SbcMusicHub,
  SbcPhotoViewer,
  SbcServerAdminConsole,
  SbcServerSwitcher,
  SbcSetupWizard,
  applySubtitleDelayOffset,
  buildExternalPlayerUrl,
  buildJellyfinSocketUrl,
  createAssSubtitleRenderer,
  createEventBus,
  createJellyfinSocketClient,
  createThemeManager,
  mergeDualSubtitleCues,
  normalizeMediaSegments,
  probeBrowserDeviceProfile,
  resolveTrickplaySpritePosition,
} from '../../../../dist-lib/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

describe('jellyfin-web Full Feature Parity Suite', () => {
  it('connects persistent Jellyfin /socket WebSocket, replies to ForceKeepAlive, and dispatches push events', () => {
    const bus = createEventBus();
    const events: Array<[string, unknown]> = [];
    bus.on('jellyfin:playstate', (d) =>
      events.push(['playstate', d && typeof d === 'object' ? Reflect.get(d, 'Command') : undefined]),
    );
    bus.on('jellyfin:syncplay', (d) =>
      events.push(['syncplay', d && typeof d === 'object' ? Reflect.get(d, 'type') : undefined]),
    );
    bus.on('jellyfin:library-changed', (d) =>
      events.push(['library', d && typeof d === 'object' ? Reflect.get(d, 'type') : undefined]),
    );

    const sent: Array<{ MessageType?: string }> = [];
    const handlers = new Map<string, (ev: { data?: string }) => void>();
    const sut = createJellyfinSocketClient({
      serverUrl: 'https://media.home.arpa/jellyfin',
      accessToken: 'tok-abc',
      deviceId: 'tv-living-room',
      eventBus: bus,
      webSocketFactory: () => ({
        readyState: 1,
        send: (data) => sent.push(JSON.parse(data)),
        close: () => {},
        addEventListener: (type, fn) => handlers.set(type, fn),
      }),
    });

    assert.equal(
      buildJellyfinSocketUrl('https://media.home.arpa/jellyfin', 'tok-abc', 'tv-1'),
      'wss://media.home.arpa/jellyfin/socket?api_key=tok-abc&deviceId=tv-1',
    );
    sut.connect();
    handlers.get('open')?.({});
    assert.equal(sut.isConnected(), true);

    handlers.get('message')?.({ data: JSON.stringify({ MessageType: 'ForceKeepAlive', Data: 60 }) });
    assert.equal(sent[0]?.MessageType, 'KeepAlive');

    handlers.get('message')?.({ data: JSON.stringify({ MessageType: 'Playstate', Data: { Command: 'Pause' } }) });
    handlers.get('message')?.({ data: JSON.stringify({ MessageType: 'SyncPlayCommand', Data: { PositionTicks: 100 } }) });
    handlers.get('message')?.({ data: JSON.stringify({ MessageType: 'LibraryChanged', Data: { ItemsAdded: ['1'] } }) });

    assert.deepEqual(events, [
      ['playstate', 'Pause'],
      ['syncplay', 'SyncPlayCommand'],
      ['library', 'LibraryChanged'],
    ]);
    sut.disconnect();
    assert.equal(sut.isConnected(), false);
  });

  it('computes Jellyfin 10.9+ tiled Trickplay sprites, probes live DeviceProfile, and handles WASM libass + Media Segments', async () => {
    const frame = resolveTrickplaySpritePosition({
      serverUrl: 'http://localhost:8096',
      itemId: 'item-42',
      positionSec: 125,
      apiKey: 'k1',
      info: { width: 320, height: 180, tileWidth: 5, tileHeight: 5, thumbnailCount: 100, intervalMs: 10_000 },
    });
    assert.equal(frame?.frameIndex, 12);
    assert.equal(frame?.tileIndex, 0);
    assert.equal(frame?.offsetX, -(2 * 320));
    assert.equal(frame?.offsetY, -(2 * 180));
    assert.ok(frame?.tileUrl.includes('/Videos/item-42/Trickplay/320/0.jpg?api_key=k1'));

    const profile = await probeBrowserDeviceProfile({
      supportsLibassWasm: true,
      mediaCapabilities: {
        async decodingInfo(cfg) {
          const ct = cfg.video?.contentType || cfg.audio?.contentType || '';
          return { supported: ct.includes('avc1') || ct.includes('vp09') || ct.includes('av01') || ct.includes('mp4a') || ct.includes('opus') };
        },
      },
    });
    assert.ok(profile.SupportedCodecs.video.includes('av1'));
    assert.ok(profile.SupportedCodecs.audio.includes('opus'));
    assert.equal(profile.SubtitleProfiles.find((s) => s.Format === 'ass')?.Method, 'External');

    let syncedSec = -1;
    let disposed = false;
    const ass = createAssSubtitleRenderer({
      factory: () => ({
        setTrack() {},
        setCurrentTime(sec) { syncedSec = sec; },
        dispose() { disposed = true; },
      }),
    });
    assert.equal(ass.backend, 'wasm-libass');
    assert.equal(ass.loadAssTrack('[Script Info]\nTitle: Demo'), true);
    ass.setDelayOffsetMs(500);
    ass.syncTime(10);
    assert.equal(syncedSec, 10.5);
    ass.destroy();
    assert.equal(disposed, true);

    const shifted = applySubtitleDelayOffset([{ id: 'cue-1', startSec: 5, endSec: 8, text: 'Hi' }], -1000);
    assert.equal(shifted[0]?.startSec, 4);
    assert.equal(mergeDualSubtitleCues('English', '日本語'), 'English\n日本語');

    const segs = normalizeMediaSegments([{ Type: 'Intro', StartTicks: 150_000_000, EndTicks: 1_050_000_000 }]);
    assert.deepEqual(segs, [{ label: 'Skip Intro', startSec: 15, endSec: 105 }]);
    assert.equal(buildExternalPlayerUrl('vlc', 'https://cdn/a.m3u8'), 'vlc://https://cdn/a.m3u8');
  });

  it('supports Jellyfin non-video media players, admin console, setup wizard, server switcher, metadata editor & themes', () => {
    const reader = mountComponent(SbcBookReader, {
      props: { bookState: { title: 'Volume 1', format: 'cbz', pages: [{ index: 0, text: 'Page 1' }, { index: 1, text: 'Page 2' }] } },
    });
    reader.root.querySelector('button[data-action="next"]')?.click();
    assert.equal(reader.dispatched[0]?.type, 'sbc-reader-progress');
    assert.equal(reader.dispatched[0]?.detail['page'], 1);

    const photos = mountComponent(SbcPhotoViewer, {
      props: { photos: [{ id: 'p1', title: 'Sunset', url: 'https://cdn/p1.jpg', camera: 'Sony A7' }] },
    });
    photos.root.querySelector('button[data-action="slideshow"]')?.click();
    assert.equal(photos.dispatched[0]?.detail['active'], true);

    const music = mountComponent(SbcMusicHub, {
      props: { musicState: { albumTitle: 'OST', tracks: [{ id: 't1', title: 'Overture' }], chapters: [{ id: 'c1', title: 'Ch 1', startSec: 30 }] } },
    });
    music.root.querySelector('button[data-action="instant-mix"]')?.click();
    assert.equal(music.dispatched[0]?.detail['action'], 'instant-mix');

    const admin = mountComponent(SbcServerAdminConsole, {
      props: { adminState: { serverName: 'Home Jellyfin', version: '10.10.2', users: [{ id: 'u1', name: 'Brad', isAdmin: true }] } },
    });
    admin.root.querySelector('button[data-op="refresh-library"]')?.click();
    assert.equal(admin.dispatched[0]?.detail['action'], 'refresh-library');

    const wizard = mountComponent(SbcSetupWizard);
    for (let i = 0; i < 4; i += 1) wizard.root.querySelector('button[data-dir="next"]')?.click();
    wizard.root.querySelector('button[data-dir="finish"]')?.click();
    assert.equal(wizard.dispatched[0]?.type, 'sbc-wizard-complete');

    const switcher = mountComponent(SbcServerSwitcher, {
      props: { servers: [{ id: 's1', name: 'Home', url: 'http://192.168.1.5:8096' }], activeServerId: 's1' },
    });
    switcher.root.querySelector('button[data-connect="s1"]')?.click();
    assert.equal(switcher.dispatched[0]?.detail['action'], 'connect');

    const meta = mountComponent(SbcMetadataEditor, {
      props: { item: { id: 'm1', title: 'Movie', tmdbId: '12345' } },
    });
    meta.root.querySelector('button[data-action="identify"]')?.click();
    assert.equal(meta.dispatched[0]?.detail['action'], 'identify');

    const themeMgr = createThemeManager({ themeId: 'jellyfin-dark' });
    themeMgr.setTheme('purple-haze');
    themeMgr.setCustomCss('.card { border-radius: 12px; }</style>');
    const css = themeMgr.renderThemeStyleBlock();
    assert.ok(Object.keys(BUILT_IN_THEMES).length >= 5);
    assert.ok(css.includes('#9333ea'));
    assert.equal(css.includes('</style>'), false);

    assert.ok(Object.keys(COMPONENT_REGISTRY).length >= 54);
  });
});
