import {
  createClientRouter,
  createDeviceContext,
  createEventBus,
  createInputManager,
  createPlaybackEngine,
  createReactiveStore,
  registerAllComponents,
  type SbcCarousel,
  type SbcHero,
  type SbcNotificationCenter,
  type SbcSettingsPanel,
  type SbcSideNav,
  type SbcVideoPlayer,
} from '../src/index.ts';
import {
  SAMPLE_ITEMS,
  WORKBENCH_DEMO_STREAM,
  WORKBENCH_ROUTES,
  type WorkbenchSampleItem,
} from './sampleItems.ts';
import { mountWorkbenchDevTools } from './catalogAndDevTools.ts';

registerAllComponents();

const eventBus = createEventBus();
const store = createReactiveStore({ eventBus });
let deviceContext = createDeviceContext({ targetId: 'desktop-web' });
let inputManager = createInputManager({ eventBus, deviceContext });
let player = createPlaybackEngine({ deviceContext, eventBus, store });
const router = createClientRouter({ eventBus, routes: WORKBENCH_ROUTES });

const navEl = document.getElementById('nav') as SbcSideNav | null;
const heroEl = document.getElementById('hero') as SbcHero | null;
const carouselEl = document.getElementById('carousel') as SbcCarousel | null;
const playerEl = document.getElementById('player') as SbcVideoPlayer | null;
const settingsEl = document.getElementById('settings') as SbcSettingsPanel | null;
const notifEl = document.getElementById('notifications') as SbcNotificationCenter | null;
const diagEl = document.getElementById('diagnostics');
const targetSelect = document.getElementById('target-select') as HTMLSelectElement | null;
let streamLoaded = false;

function renderState(): void {
  const st = store.getState();
  const route = router.getCurrent().path;
  if (navEl) navEl.activePath = route;
  if (heroEl) heroEl.item = SAMPLE_ITEMS[0];
  if (carouselEl) carouselEl.items = SAMPLE_ITEMS;
  if (playerEl) playerEl.playerState = player.getState();
  if (settingsEl) {
    settingsEl.settings = st.settings;
    settingsEl.deviceInfo = {
      targetId: deviceContext.targetId, clientClass: deviceContext.clientClass,
      inputMode: inputManager.getMode(), basePath: router.basePath,
      packaged: router.packaged, playbackProfile: deviceContext.playbackProfile,
    };
  }
  if (notifEl) notifEl.notifications = st.notifications;
  if (diagEl) {
    diagEl.textContent = JSON.stringify({
      route, basePath: router.basePath, publicPath: router.publicPath,
      targetId: deviceContext.targetId, clientClass: deviceContext.clientClass,
      inputMode: inputManager.getMode(), watchlistCount: st.watchlist.length,
    }, null, 2);
  }
}

async function startDemoStream(subtitleLine: string): Promise<void> {
  if (!playerEl) return;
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

if (SAMPLE_ITEMS[0]) player.load(SAMPLE_ITEMS[0], { upNextItem: SAMPLE_ITEMS[1] ?? null });
router.start();

document.addEventListener('sbc-navigate', (e) => {
  const detail = (e as CustomEvent<{ path?: string }>).detail;
  router.navigate(detail?.path || '/');
  renderState();
});

document.addEventListener('sbc-hero-action', async (e) => {
  const detail = (e as CustomEvent<{ action?: string; item?: WorkbenchSampleItem }>).detail;
  if (!detail?.item) return;
  if (detail.action === 'play') {
    player.load(detail.item, { upNextItem: SAMPLE_ITEMS[1] ?? null });
    await startDemoStream(`Playing ${detail.item.title} via Shaka Player (MPEG-DASH)`);
  } else if (detail.action === 'watchlist') {
    store.dispatch('WATCHLIST/TOGGLE', detail.item);
    store.dispatch('NOTIFICATION/PUSH', { message: `Updated watchlist: ${detail.item.title}` });
  }
  renderState();
});

document.addEventListener('sbc-select-item', (e) => {
  const detail = (e as CustomEvent<{ item?: WorkbenchSampleItem }>).detail;
  if (!detail?.item) return;
  player.load(detail.item);
  router.navigate(`/items/${detail.item.id}`);
  renderState();
});

document.addEventListener('sbc-player-action', async (e) => {
  const detail = (e as CustomEvent<{ command?: string; subtitleTrack?: string; audioTrack?: string; rate?: number }>).detail;
  const cmd = detail?.command;
  const cur = player.getState();
  if (cmd === 'toggle-play') {
    if (!streamLoaded) await startDemoStream('OpenClient Workbench — Live Shaka Player Stream');
    else if (cur.status === 'playing') player.pause();
    else player.play();
  } else if (cmd === 'seek-back') player.seek(cur.positionSec - 10);
  else if (cmd === 'seek-forward') player.seek(cur.positionSec + 10);
  else if (cmd === 'set-subtitle' && detail.subtitleTrack) player.setSubtitleTrack(detail.subtitleTrack);
  else if (cmd === 'set-audio' && detail.audioTrack) player.setAudioTrack(detail.audioTrack);
  else if (cmd === 'set-rate' && detail.rate !== undefined) player.setPlaybackRate(detail.rate);
  else if (cmd === 'skip') player.skipActiveSegment();
  renderState();
});

document.addEventListener('sbc-setting-change', (e) => {
  const detail = (e as CustomEvent<{ key?: string; value?: unknown }>).detail;
  if (detail?.key) store.dispatch('SETTINGS/UPDATE', { [detail.key]: detail.value });
  renderState();
});

document.addEventListener('sbc-dismiss-notification', (e) => {
  const detail = (e as CustomEvent<{ id?: string }>).detail;
  if (detail?.id) store.dispatch('NOTIFICATION/DISMISS', detail.id);
  renderState();
});

targetSelect?.addEventListener('change', () => {
  deviceContext = createDeviceContext({ targetId: targetSelect.value });
  inputManager = createInputManager({ eventBus, deviceContext });
  player = createPlaybackEngine({ deviceContext, eventBus, store });
  if (SAMPLE_ITEMS[0]) player.load(SAMPLE_ITEMS[0], { upNextItem: SAMPLE_ITEMS[1] ?? null });
  renderState();
});

window.addEventListener('keydown', (e) => { if (inputManager.handleKeyEvent(e)) renderState(); });
mountWorkbenchDevTools({ getDeviceContext: () => deviceContext, getInputManager: () => inputManager, getPlayer: () => player, router, eventBus });
renderState();
