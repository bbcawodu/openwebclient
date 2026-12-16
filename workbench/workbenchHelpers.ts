import {
  OPEN_COMICS_AND_MANGA_LIBRARY,
  type ClientRouter,
  type InputManager,
  type SbcBookReader,
  type SpatialDomNavigator,
} from '../src/index.ts';

/** Maps a workbench router path to its active `.panel[data-panel]` identifier. */
export function resolveActivePanel(routePath: string): string {
  if (routePath === '/browse') return 'browse';
  if (routePath === '/books') return 'books';
  if (routePath === '/player' || routePath.startsWith('/items/')) return 'player';

  if (routePath === '/search') return 'search';
  if (routePath === '/watchlist') return 'watchlist';
  if (routePath === '/profiles') return 'profiles';
  if (routePath === '/settings') return 'settings';

  return 'home';
}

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
        `<button type="button" class="filter-pill${v.id === activeVol?.id ? ' active' : ''}" data-comic="${v.id}" data-focusable="true">${v.kind} · ${v.title.split('—')[0]?.trim()}</button>`,
    ).join('');
  }

  if (bookReaderEl && activeVol) {
    bookReaderEl.bookState = {
      title: activeVol.title,
      format: activeVol.format,
      pages: activeVol.pages,
      currentPage: 0,
    };
  }
}

/** Handles global LRUD arrow navigation, DevTools shortcut (`Shift+D` / `F2`), and Escape/Back closing. */
export function handleWorkbenchKeyDown(
  e: KeyboardEvent,
  deps: {
    getInputManager: () => InputManager;
    spatialNav: SpatialDomNavigator;
    router: ClientRouter;
    devTools: { toggle(): void; isOpen(): boolean; close(): void };
  },
): void {
  const tag = (e.target as HTMLElement | null)?.tagName;
  const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';

  if ((e.key === 'F2' || (e.shiftKey && e.key.toLowerCase() === 'd')) && !isTyping) {
    e.preventDefault();
    deps.devTools.toggle();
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
