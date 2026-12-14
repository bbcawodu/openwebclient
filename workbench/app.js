import {
  createClientRouter,
  createDeviceContext,
  createEventBus,
  createInputManager,
  createPlaybackEngine,
  createReactiveStore,
  registerAllComponents,
} from './src/index.js';

registerAllComponents();

const eventBus = createEventBus();
const store = createReactiveStore({ eventBus });
let deviceContext = createDeviceContext({ targetId: 'desktop-web' });
let inputManager = createInputManager({ eventBus, deviceContext });
let player = createPlaybackEngine({ deviceContext, eventBus, store });

const router = createClientRouter({
  eventBus,
  routes: [
    { path: '/', name: 'home' },
    { path: '/browse', name: 'browse' },
    { path: '/search', name: 'search' },
    { path: '/watchlist', name: 'watchlist' },
    { path: '/settings', name: 'settings' },
    { path: '/items/:id', name: 'details' },
  ],
});

const SAMPLE_ITEMS = [
  {
    id: 'item-1',
    title: 'Orbital Mechanics Documentary',
    kind: 'FEATURE',
    rating: 'PG',
    year: 2026,
    durationSec: 3600,
    durationLabel: '60m',
    synopsis: 'Unbranded reference media stream demonstrating unified browser, TV, and console playback.',
    skipSegments: [{ label: 'Intro', startSec: 15, endSec: 65 }],
  },
  {
    id: 'item-2',
    title: 'Distributed Systems Lecture Series',
    kind: 'SERIES',
    rating: 'G',
    year: 2026,
    durationSec: 2400,
    durationLabel: '40m',
    synopsis: 'Open educational catalog item for cross-client testing.',
  },
  {
    id: 'item-3',
    title: 'Live Signal Test Feed',
    kind: 'LIVE',
    rating: 'NR',
    year: 2026,
    durationSec: 0,
    durationLabel: 'LIVE',
    isLive: true,
    synopsis: 'Simulated live linear transport state.',
  },
];

const navEl = document.getElementById('nav');
const heroEl = document.getElementById('hero');
const carouselEl = document.getElementById('carousel');
const playerEl = document.getElementById('player');
const settingsEl = document.getElementById('settings');
const notifEl = document.getElementById('notifications');
const diagEl = document.getElementById('diagnostics');
const targetSelect = document.getElementById('target-select');

function renderState() {
  const st = store.getState();
  navEl.activePath = router.getCurrent().path;
  heroEl.item = SAMPLE_ITEMS[0];
  carouselEl.items = SAMPLE_ITEMS;
  playerEl.playerState = player.getState();
  settingsEl.settings = st.settings;
  settingsEl.deviceInfo = {
    targetId: deviceContext.targetId,
    clientClass: deviceContext.clientClass,
    inputMode: inputManager.getMode(),
    basePath: router.basePath,
    packaged: router.packaged,
    playbackProfile: deviceContext.playbackProfile,
  };
  notifEl.notifications = st.notifications;
  diagEl.textContent = JSON.stringify(
    {
      route: router.getCurrent().path,
      basePath: router.basePath,
      publicPath: router.publicPath,
      targetId: deviceContext.targetId,
      clientClass: deviceContext.clientClass,
      inputMode: inputManager.getMode(),
      watchlistCount: st.watchlist.length,
    },
    null,
    2,
  );
}

player.load(SAMPLE_ITEMS[0], { upNextItem: SAMPLE_ITEMS[1] });
router.start();

document.addEventListener('sbc-navigate', (e) => {
  router.navigate(e.detail.path);
  renderState();
});

let streamLoaded = false;

document.addEventListener('sbc-hero-action', async (e) => {
  if (e.detail.action === 'play') {
    player.load(e.detail.item, { upNextItem: SAMPLE_ITEMS[1] });
    streamLoaded = true;
    await playerEl.loadMedia({
      streamUrl: 'https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd',
      format: 'dash',
      deviceContext,
      eventBus,
      subtitlesText: `WEBVTT\n\n00:00:00.500 --> 00:00:08.000\nPlaying ${e.detail.item.title} via Shaka Player (MPEG-DASH)`,
      autoplay: true,
    });
  } else if (e.detail.action === 'watchlist') {
    store.dispatch('WATCHLIST/TOGGLE', e.detail.item);
    store.dispatch('NOTIFICATION/PUSH', { message: `Updated watchlist: ${e.detail.item.title}` });
  }
  renderState();
});

document.addEventListener('sbc-select-item', (e) => {
  if (e.detail.item) {
    player.load(e.detail.item);
    router.navigate(`/items/${e.detail.item.id}`);
    renderState();
  }
});

document.addEventListener('sbc-player-action', async (e) => {
  const cmd = e.detail.command;
  const cur = player.getState();
  if (cmd === 'toggle-play') {
    if (!streamLoaded) {
      streamLoaded = true;
      await playerEl.loadMedia({
        streamUrl: 'https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd',
        format: 'dash',
        deviceContext,
        eventBus,
        subtitlesText: `WEBVTT\n\n00:00:00.500 --> 00:00:08.000\nOpenClient Workbench — Live Shaka Player Stream`,
        autoplay: true,
      });
    } else {
      cur.status === 'playing' ? player.pause() : player.play();
    }
  } else if (cmd === 'seek-back') player.seek(cur.positionSec - 10);
  else if (cmd === 'seek-forward') player.seek(cur.positionSec + 10);
  else if (cmd === 'set-subtitle') player.setSubtitleTrack(e.detail.subtitleTrack);
  else if (cmd === 'set-audio') player.setAudioTrack(e.detail.audioTrack);
  else if (cmd === 'set-rate') player.setPlaybackRate(e.detail.rate);
  else if (cmd === 'skip') player.skipActiveSegment();
  renderState();
});

document.addEventListener('sbc-setting-change', (e) => {
  store.dispatch('SETTINGS/UPDATE', { [e.detail.key]: e.detail.value });
  renderState();
});

document.addEventListener('sbc-dismiss-notification', (e) => {
  store.dispatch('NOTIFICATION/DISMISS', e.detail.id);
  renderState();
});

targetSelect.addEventListener('change', () => {
  deviceContext = createDeviceContext({ targetId: targetSelect.value });
  inputManager = createInputManager({ eventBus, deviceContext });
  player = createPlaybackEngine({ deviceContext, eventBus, store });
  player.load(SAMPLE_ITEMS[0], { upNextItem: SAMPLE_ITEMS[1] });
  renderState();
});

window.addEventListener('keydown', (e) => {
  if (inputManager.handleKeyEvent(e)) renderState();
});

renderState();
