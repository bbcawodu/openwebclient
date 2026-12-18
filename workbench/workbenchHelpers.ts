import {
  DEFAULT_EPG,
  DEFAULT_LIVE_CHANNELS,
  OPEN_COMICS_AND_MANGA_LIBRARY,
  isEditableEventTarget,
  isNativeArrowControl,
  type ClientRouter,
  type InputManager,
  type SbcBookReader,
  type SbcCarousel,
  type SbcLiveTvGuide,
  type SpatialDomNavigator,
} from '../src/index.ts';
import type { WorkbenchSampleItem } from './sampleItems.ts';

/** Seeds `<sbc-live-tv-guide>` with verified 24/7 live IPTV channels and EPG rows. */
export function initWorkbenchLiveTv(guide: SbcLiveTvGuide | null): void {
  if (!guide) return;

  guide.channels = DEFAULT_LIVE_CHANNELS.map((c) => ({
    id: String(c.id ?? ''),
    title: String(c.title ?? 'Live IPTV'),
    streamUrl: String(c['streamUrl'] ?? ''),
    group: Array.isArray(c.genres) ? c.genres.join(' · ') : 'Live IPTV',
  }));
  guide.programs = [...DEFAULT_EPG];
}

/** Populates the home discovery rails from the active catalog snapshot. */
export function renderHomeCarousels(
  items: ReadonlyArray<WorkbenchSampleItem>,
  slots: {
    continueEl: SbcCarousel | null;
    animeEl: SbcCarousel | null;
    combatEl: SbcCarousel | null;
    scifiEl: SbcCarousel | null;
    noirEl: SbcCarousel | null;
    docsEl: SbcCarousel | null;
    musicEl: SbcCarousel | null;
  },
): void {
  if (slots.continueEl) slots.continueEl.items = items.filter((i) => (i.progressPct ?? 0) > 0);
  if (slots.animeEl) slots.animeEl.items = items.filter((i) => i.category === 'anime').slice(0, 16);
  if (slots.combatEl) slots.combatEl.items = items.filter((i) => i.category === 'combat').slice(0, 16);

  if (slots.scifiEl) slots.scifiEl.items = items.filter((i) => i.category === 'scifi').slice(0, 16);
  if (slots.noirEl) slots.noirEl.items = items.filter((i) => i.category === 'noir').slice(0, 16);
  if (slots.docsEl) slots.docsEl.items = items.filter((i) => i.category === 'documentary').slice(0, 16);
  if (slots.musicEl) slots.musicEl.items = items.filter((i) => i.category === 'music' || i.category === 'sports' || i.category === 'live').slice(0, 16);
}

/** Maps a workbench router path to its active `.panel[data-panel]` identifier. */
export function resolveActivePanel(routePath: string): string {
  if (routePath === '/browse') return 'browse';
  if (routePath === '/live-tv') return 'live-tv';
  if (routePath === '/source') return 'source';
  if (routePath === '/books') return 'books';
  if (routePath === '/player' || routePath.startsWith('/items/')) return 'player';

  if (routePath === '/search') return 'search';
  if (routePath === '/watchlist') return 'watchlist';
  if (routePath === '/profiles') return 'profiles';
  if (routePath === '/settings') return 'settings';

  return 'home';
}

let lastRenderedComicId: string | null = null;

/** Renders the selectable Comics & Manga volume pills and hydrates `<sbc-book-reader>`. */
export function renderComicsPanel(
  comicPickerEl: HTMLElement | null,
  bookReaderEl: SbcBookReader | null,
  activeComicId: string,
): void {
  const activeVol =
    OPEN_COMICS_AND_MANGA_LIBRARY.find((v) => v.id === activeComicId) ?? OPEN_COMICS_AND_MANGA_LIBRARY[0];

  if (comicPickerEl) {
    comicPickerEl.innerHTML = OPEN_COMICS_AND_MANGA_LIBRARY.map(
      (v) =>
        `<button type="button" class="filter-pill${v.id === activeVol?.id ? ' active' : ''}" aria-pressed="${v.id === activeVol?.id ? 'true' : 'false'}" data-comic="${v.id}" data-focusable="true">${v.kind} · ${v.title.split('—')[0]?.trim()} (${v.pages.length}p)</button>`,
    ).join('');
  }

  if (bookReaderEl && activeVol && lastRenderedComicId !== activeVol.id) {
    lastRenderedComicId = activeVol.id;
    bookReaderEl.bookState = {
      title: activeVol.title,
      format: activeVol.format,
      readingDirection: activeVol.readingDirection,
      pages: activeVol.pages,
      currentPage: 0,
    };
  }
}

/** Handles global LRUD arrow navigation, `/` search jump, DevTools (`Shift+D`/`F2`), and Escape/Back closing. */
export function handleWorkbenchKeyDown(
  e: KeyboardEvent,
  deps: {
    getInputManager: () => InputManager;
    spatialNav: SpatialDomNavigator;
    router: ClientRouter;
    devTools: { toggle(): void; isOpen(): boolean; close(): void };
    layoutInspectorEl?: { open: boolean } | null;
    navEl?: { menuOpen: boolean; closeMenu(): void } | null;
    searchViewEl?: { focusInput?(): void } | null;
  },
): void {
  if (e.defaultPrevented) return;

  const isTyping = isEditableEventTarget(e);
  if (isTyping || isNativeArrowControl(e)) return;

  if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping) {
    e.preventDefault();
    if (deps.router.getCurrent().path !== '/search') deps.router.navigate('/search');
    queueMicrotask(() => deps.searchViewEl?.focusInput?.());
    return;
  }

  if ((e.key === 'F2' || (e.shiftKey && e.key.toLowerCase() === 'd')) && !isTyping) {
    e.preventDefault();
    deps.devTools.toggle();
    if (deps.layoutInspectorEl) deps.layoutInspectorEl.open = deps.devTools.isOpen();
    return;
  }

  if (e.key === 'Escape' && deps.layoutInspectorEl?.open) {
    e.preventDefault();
    deps.layoutInspectorEl.open = false;
    return;
  }

  if (e.key === 'Escape' && deps.navEl?.menuOpen) {
    e.preventDefault();
    deps.navEl.closeMenu();
    return;
  }

  if (e.key === 'Escape' && deps.devTools.isOpen()) {
    e.preventDefault();
    deps.devTools.close();
    return;
  }

  const action = deps.getInputManager().handleKeyEvent(e)?.action;
  if (!action) return;

  if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
    e.preventDefault();
    deps.spatialNav.move(action);
  } else if (action === 'back') {
    if (deps.devTools.isOpen()) deps.devTools.close();
    else if (deps.router.getCurrent().path !== '/') deps.router.navigate('/');
  }
}
