import {
  createClientRouter,
  createDeviceContext,
  createEventBus,
  createInputManager,
  createPlaybackEngine,
  createReactiveStore,
  registerAllComponents,
} from './src/index.js';
import {
  SAMPLE_ITEMS,
  WORKBENCH_DEMO_STREAM,
  WORKBENCH_ROUTES,
} from './sampleItems.js';

registerAllComponents();

const eventBus = createEventBus();
const store = createReactiveStore({ eventBus });
let deviceContext = createDeviceContext({ targetId: 'desktop-web' });
let inputManager = createInputManager({ eventBus, deviceContext });
let player = createPlaybackEngine({ deviceContext, eventBus, store });
const router = createClientRouter({ eventBus, routes: WORKBENCH_ROUTES });

const navEl = document.getElementById('nav');
const heroEl = document.getElementById('hero');
const carouselEl = document.getElementById('carousel');
const playerEl = document.getElementById('player');
const settingsEl = document.getElementById('settings');
const notifEl = document.getElementById('notifications');
const diagEl = document.getElementById('diagnostics');
const targetSelect = document.getElementById('target-select');
let streamLoaded = false;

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

async function startDemoStream(subtitleLine) {
  streamLoaded = true;
  await playerEl.loadMedia({
    streamUrl: WORKBENCH_DEMO_STREAM,
    format: 'dash',
    deviceContext,
    eventBus,
    subtitlesText: `WEBVTT\n\n00:00:00.500 --> 00:00:08.000\n${subtitleLine}`,
    autoplay: true,
  });
}

player.load(SAMPLE_ITEMS[0], { upNextItem: SAMPLE_ITEMS[1] });
router.start();

document.addEventListener('sbc-navigate', (e) => {
  router.navigate(e.detail.path);
  renderState();
});

document.addEventListener('sbc-hero-action', async (e) => {
  if (e.detail.action === 'play') {
    player.load(e.detail.item, { upNextItem: SAMPLE_ITEMS[1] });
    await startDemoStream(`Playing ${e.detail.item.title} via Shaka Player (MPEG-DASH)`);
  } else if (e.detail.action === 'watchlist') {
    store.dispatch('WATCHLIST/TOGGLE', e.detail.item);
    store.dispatch('NOTIFICATION/PUSH', {
      message: `Updated watchlist: ${e.detail.item.title}`,
    });
  }
  renderState();
});

document.addEventListener('sbc-select-item', (e) => {
  if (!e.detail.item) return;
  player.load(e.detail.item);
  router.navigate(`/items/${e.detail.item.id}`);
  renderState();
});

document.addEventListener('sbc-player-action', async (e) => {
  const cmd = e.detail.command;
  const cur = player.getState();
  if (cmd === 'toggle-play') {
    if (!streamLoaded) await startDemoStream('OpenClient Workbench — Live Shaka Player Stream');
    else cur.status === 'playing' ? player.pause() : player.play();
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
