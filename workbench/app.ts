import {
  applyDeviceTargetPresentation, createClientRouter, createDeviceContext,
  createEventBus, createInputManager, createOpsSignalsClient, createPlaybackEngine,
  createReactiveStore, getActiveTheme, getComponentMemoryStats,
  getDefaultViewportReclaimer, registerAllComponents,
  type SbcCarousel, type SbcHero, type SbcNotificationCenter,
  type SbcProfileSwitcher, type SbcSearchView, type SbcSettingsPanel,
  type SbcSideNav, type SbcVideoPlayer,
} from '../src/index.ts';
import {
  loadWorkbenchBackendSnapshot,
  type WorkbenchBackendSnapshot,
} from './backendBridge.ts';
import { bindWorkbenchEvents } from './bindWorkbenchEvents.ts';
import { mountWorkbenchDevTools } from './catalogAndDevTools.ts';
import {
  SAMPLE_ITEMS, WORKBENCH_DEMO_STREAM, WORKBENCH_NAV_ITEMS, WORKBENCH_ROUTES,
  type WorkbenchSampleItem,
} from './sampleItems.ts';
import { initWorkbenchTheme } from './themeBridge.ts';

registerAllComponents();
initWorkbenchTheme(document.getElementById('theme-select') as HTMLSelectElement | null);

const urlParams = new URLSearchParams(window.location.search);
const eventBus = createEventBus();
const store = createReactiveStore({ eventBus });
let deviceContext = createDeviceContext({ targetId: urlParams.get('target') || 'desktop-web' });
let inputManager = createInputManager({ eventBus, deviceContext });
let player = createPlaybackEngine({ deviceContext, eventBus, store });
let activeItems: ReadonlyArray<WorkbenchSampleItem> = SAMPLE_ITEMS;
let activeBackend: WorkbenchBackendSnapshot | null = null;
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
const profilesEl = document.getElementById('profiles') as SbcProfileSwitcher | null;
const playerSlot = document.getElementById('player-slot');
let playerEl: SbcVideoPlayer | null = null;
const settingsEl = document.getElementById('settings') as SbcSettingsPanel | null;
const notifEl = document.getElementById('notifications') as SbcNotificationCenter | null;
const diagEl = document.getElementById('diagnostics');
const targetSelect = document.getElementById('target-select') as HTMLSelectElement | null;
const backendSelect = document.getElementById('backend-select') as HTMLSelectElement | null;
const deviceCapSummaryEl = document.getElementById('device-capability-summary');
const backendCapSummaryEl = document.getElementById('backend-capability-summary');
const panels = Array.from(document.querySelectorAll<HTMLElement>('.panel'));
let streamLoaded = false;
let searchQuery = '';

if (navEl) navEl.items = [...WORKBENCH_NAV_ITEMS];
if (targetSelect) targetSelect.value = deviceContext.targetId;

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
  const presentation = applyDeviceTargetPresentation(deviceContext);

  for (const panel of panels) {
    panel.classList.toggle('active', panel.dataset['panel'] === activePanel);
  }

  if (deviceCapSummaryEl) deviceCapSummaryEl.textContent = presentation.summary;
  if (backendCapSummaryEl && activeBackend) {
    backendCapSummaryEl.textContent = activeBackend.capabilitiesSummary;
  }

  if (activePanel === 'player') {
    const mounted = ensurePlayerMounted();
    if (mounted) mounted.playerState = player.getState();
  } else {
    unmountPlayer();
  }

  if (navEl) navEl.activePath = route.startsWith('/items/') ? '/player' : route;
  if (heroEl) heroEl.item = activeItems[0];
  if (carouselEl) {
    carouselEl.titleText = activeBackend?.flavor === 'ott' ? 'Featured Simulcasts & Originals' : 'Featured Jellyfin Library';
    carouselEl.items = activeItems;
  }
  if (browseCarouselEl) browseCarouselEl.items = activeItems;
  if (profilesEl && activeBackend) profilesEl.profiles = activeBackend.profiles;

  if (searchViewEl) {
    const q = searchQuery.trim().toLowerCase();
    searchViewEl.showVirtualKeyboard = presentation.requiresVirtualKeyboard;
    searchViewEl.query = searchQuery;
    searchViewEl.results = q
      ? activeItems.filter((i) => `${i.title} ${i.kind} ${i.synopsis}`.toLowerCase().includes(q))
      : [...activeItems];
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
      route, activePanel, theme: getActiveTheme().id, uiMode: presentation.uiMode,
      backendId: activeBackend?.backendId ?? 'local', targetId: deviceContext.targetId,
      clientClass: deviceContext.clientClass, inputMode: inputManager.getMode(),
      safeAreaInsetPx: presentation.safeAreaInsetPx, watchlistCount: st.watchlist.length,
      memory: { ...memStats, ...reclaimStats }, opsSignals: opsSignals.getSnapshot(),
    }, null, 2);
  }
}

async function applyBackendFlavor(flavor: string, announce = false): Promise<void> {
  const snapshot = await loadWorkbenchBackendSnapshot(flavor);
  activeBackend = snapshot;
  activeItems = snapshot.items;

  if (backendSelect) backendSelect.value = snapshot.flavor;
  if (activeItems[0]) player.load(activeItems[0], { upNextItem: activeItems[1] ?? null });
  if (announce) store.dispatch('NOTIFICATION/PUSH', { message: `Switched source: ${snapshot.label}` });

  renderState();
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

router.start();
router.subscribe(renderState);

bindWorkbenchEvents({
  router, store, getPlayer: () => player, getActiveItems: () => activeItems,
  getStreamLoaded: () => streamLoaded, setSearchQuery: (q) => { searchQuery = q; },
  startDemoStream, renderState, targetSelect, backendSelect,
  onSelectTarget: (targetId) => {
    deviceContext = createDeviceContext({ targetId });
    inputManager = createInputManager({ eventBus, deviceContext });
    player = createPlaybackEngine({ deviceContext, eventBus, store });

    const pres = applyDeviceTargetPresentation(deviceContext);
    if (activeItems[0]) player.load(activeItems[0], { upNextItem: activeItems[1] ?? null });
    store.dispatch('NOTIFICATION/PUSH', { message: `Device target: ${pres.summary}` });
    renderState();
  },
  onSelectBackend: (flavor) => { void applyBackendFlavor(flavor, true); },
  onKeyDown: (e) => { if (inputManager.handleKeyEvent(e)) renderState(); },
  onPageHide: unmountPlayer,
});

mountWorkbenchDevTools({ getDeviceContext: () => deviceContext, getInputManager: () => inputManager, getPlayer: () => player, router, eventBus });
void applyBackendFlavor(urlParams.get('backend') || 'jellyfin');
