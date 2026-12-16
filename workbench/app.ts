import {
  createClientRouter,
  createDeviceContext,
  createEventBus,
  createInputManager,
  createOpsSignalsClient,
  createPlaybackEngine,
  createReactiveStore,
  getComponentMemoryStats,
  getDefaultViewportReclaimer,
  registerAllComponents,
  type SbcCarousel,
  type SbcHero,
  type SbcNotificationCenter,
  type SbcSearchView,
  type SbcSettingsPanel,
  type SbcSideNav,
  type SbcVideoPlayer,
} from '../src/index.ts';
import {
  SAMPLE_ITEMS,
  WORKBENCH_DEMO_STREAM,
  WORKBENCH_NAV_ITEMS,
  WORKBENCH_ROUTES,
  type WorkbenchSampleItem,
} from './sampleItems.ts';
import { mountWorkbenchDevTools } from './catalogAndDevTools.ts';
import {
  dispatchWorkbenchPlayerAction,
  type WorkbenchPlayerActionDetail,
} from './playerCommands.ts';

registerAllComponents();

const eventBus = createEventBus();
const store = createReactiveStore({ eventBus });
let deviceContext = createDeviceContext({ targetId: 'desktop-web' });
let inputManager = createInputManager({ eventBus, deviceContext });
let player = createPlaybackEngine({ deviceContext, eventBus, store });
const router = createClientRouter({ eventBus, routes: WORKBENCH_ROUTES });
const signalsMeta = document.querySelector<HTMLMetaElement>('meta[name="ops-signals-url"]')?.content?.trim();
const opsSignals = createOpsSignalsClient({
  app: 'openclient-workbench',
  targetId: deviceContext.targetId,
  endpointUrl: window.location.protocol === 'https:' && signalsMeta ? signalsMeta : null,
  batchSize: 5,
  flushIntervalMs: 8000,
});

const navEl = document.getElementById('nav') as SbcSideNav | null;
const heroEl = document.getElementById('hero') as SbcHero | null;
const carouselEl = document.getElementById('carousel') as SbcCarousel | null;
const browseCarouselEl = document.getElementById('browse-carousel') as SbcCarousel | null;
const watchlistCarouselEl = document.getElementById('watchlist-carousel') as SbcCarousel | null;
const watchlistEmptyEl = document.getElementById('watchlist-empty');
const searchViewEl = document.getElementById('search-view') as SbcSearchView | null;
const playerSlot = document.getElementById('player-slot');
let playerEl: SbcVideoPlayer | null = null;
const settingsEl = document.getElementById('settings') as SbcSettingsPanel | null;
const notifEl = document.getElementById('notifications') as SbcNotificationCenter | null;
const diagEl = document.getElementById('diagnostics');
const targetSelect = document.getElementById('target-select') as HTMLSelectElement | null;
const panels = Array.from(document.querySelectorAll<HTMLElement>('.panel'));
let streamLoaded = false;
let searchQuery = '';

if (navEl) navEl.items = [...WORKBENCH_NAV_ITEMS];

function resolveActivePanel(routePath: string): string {
  if (routePath === '/browse') return 'browse';
  if (routePath === '/player' || routePath.startsWith('/items/')) return 'player';
  if (routePath === '/search') return 'search';

  if (routePath === '/watchlist') return 'watchlist';
  if (routePath === '/profiles') return 'profiles';
  if (routePath === '/settings') return 'settings';
  return 'home';
}

function unmountPlayer(): void {
  if (playerEl) {
    playerEl.stop?.();
    playerEl.remove();
    playerEl = null;
  }
  if (playerSlot) playerSlot.innerHTML = '';
  streamLoaded = false;
  player.pause?.();
}

function ensurePlayerMounted(): SbcVideoPlayer | null {
  if (!playerSlot) return null;
  if (!playerEl || !playerSlot.contains(playerEl)) {
    playerSlot.innerHTML = '';
    playerEl = document.createElement('sbc-video-player') as SbcVideoPlayer;
    playerEl.id = 'player';
    playerSlot.appendChild(playerEl);
  }
  return playerEl;
}

function renderState(): void {
  const st = store.getState();
  const route = router.getCurrent().path;
  const activePanel = resolveActivePanel(route);

  for (const panel of panels) {
    panel.classList.toggle('active', panel.dataset['panel'] === activePanel);
  }

  if (activePanel === 'player') {
    const mounted = ensurePlayerMounted();
    if (mounted) mounted.playerState = player.getState();
  } else {
    unmountPlayer();
  }

  if (navEl) navEl.activePath = route.startsWith('/items/') ? '/player' : route;
  if (heroEl) heroEl.item = SAMPLE_ITEMS[0];
  if (carouselEl) carouselEl.items = SAMPLE_ITEMS;
  if (browseCarouselEl) browseCarouselEl.items = SAMPLE_ITEMS;

  if (searchViewEl) {
    const q = searchQuery.trim().toLowerCase();
    searchViewEl.query = searchQuery;
    searchViewEl.results = q
      ? SAMPLE_ITEMS.filter((i) => `${i.title} ${i.kind} ${i.synopsis}`.toLowerCase().includes(q))
      : [...SAMPLE_ITEMS];
  }

  const saved = st.watchlist as WorkbenchSampleItem[];
  if (watchlistEmptyEl) watchlistEmptyEl.hidden = saved.length > 0;
  if (watchlistCarouselEl) {
    watchlistCarouselEl.hidden = saved.length === 0;
    watchlistCarouselEl.items = saved;
  }

  if (settingsEl) {
    settingsEl.settings = st.settings;
    settingsEl.deviceInfo = {
      targetId: deviceContext.targetId, clientClass: deviceContext.clientClass,
      inputMode: inputManager.getMode(), basePath: router.basePath,
      packaged: router.packaged, playbackProfile: deviceContext.playbackProfile,
    };
  }
  if (notifEl) notifEl.notifications = st.notifications;

  const memStats = getComponentMemoryStats();
  const reclaimStats = getDefaultViewportReclaimer().getStats();
  opsSignals.recordRouteView(route);
  opsSignals.recordMemorySnapshot({ mountedComponents: memStats.mountedCount, reclaimedRegions: reclaimStats.reclaimedCount });

  if (diagEl) {
    diagEl.textContent = JSON.stringify({
      route, activePanel, basePath: router.basePath, publicPath: router.publicPath,
      targetId: deviceContext.targetId, clientClass: deviceContext.clientClass,
      inputMode: inputManager.getMode(), watchlistCount: st.watchlist.length,
      memory: { ...memStats, ...reclaimStats }, opsSignals: opsSignals.getSnapshot(),
    }, null, 2);
  }
}

async function startDemoStream(subtitleLine: string): Promise<void> {
  const mounted = ensurePlayerMounted();
  if (!mounted) return;
  streamLoaded = true;
  await mounted.loadMedia({
    streamUrl: WORKBENCH_DEMO_STREAM, format: 'dash', deviceContext, eventBus,
    subtitlesText: `WEBVTT\n\n00:00:00.500 --> 00:00:08.000\n${subtitleLine}`, autoplay: true,
  });
}

if (SAMPLE_ITEMS[0]) player.load(SAMPLE_ITEMS[0], { upNextItem: SAMPLE_ITEMS[1] ?? null });
router.start();
router.subscribe(renderState);

document.addEventListener('sbc-navigate', (e) => {
  const detail = (e as CustomEvent<{ path?: string }>).detail;
  router.navigate(detail?.path || '/');
  renderState();
});

document.addEventListener('sbc-hero-action', async (e) => {
  const detail = (e as CustomEvent<{ action?: string; item?: WorkbenchSampleItem }>).detail;
  if (!detail?.item) return;

  if (detail.action === 'play' || detail.action === 'details') {
    player.load(detail.item, { upNextItem: SAMPLE_ITEMS[1] ?? null });
    router.navigate('/player');
    renderState();
    await startDemoStream(`Playing ${detail.item.title} via Shaka Player (MPEG-DASH)`);
  } else if (detail.action === 'watchlist') {
    store.dispatch('WATCHLIST/TOGGLE', detail.item);
    store.dispatch('NOTIFICATION/PUSH', { message: `Updated My List: ${detail.item.title}` });
  }
  renderState();
});

document.addEventListener('sbc-select-item', async (e) => {
  const detail = (e as CustomEvent<{ item?: WorkbenchSampleItem }>).detail;
  if (!detail?.item) return;

  player.load(detail.item);
  router.navigate(`/items/${detail.item.id}`);
  renderState();
  await startDemoStream(`Playing ${detail.item.title} via Shaka Player (MPEG-DASH)`);
  renderState();
});

document.addEventListener('sbc-search', (e) => {
  const detail = (e as CustomEvent<{ query?: string }>).detail;
  searchQuery = detail?.query ?? '';
  renderState();
});

document.addEventListener('sbc-player-action', async (e) => {
  const detail = (e as CustomEvent<WorkbenchPlayerActionDetail>).detail;
  await dispatchWorkbenchPlayerAction(player, detail, () => streamLoaded, startDemoStream);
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
window.addEventListener('pagehide', unmountPlayer);
window.addEventListener('pageshow', () => {
  router.resolveCurrent();
  renderState();
});
mountWorkbenchDevTools({ getDeviceContext: () => deviceContext, getInputManager: () => inputManager, getPlayer: () => player, router, eventBus });
renderState();
