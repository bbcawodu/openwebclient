import type {
  ClientRouter,
  PlaybackEngine,
  ReactiveStore,
} from '../src/index.ts';
import type { WorkbenchSampleItem } from './sampleItems.ts';
import {
  dispatchWorkbenchPlayerAction,
  type WorkbenchPlayerActionDetail,
} from './playerCommands.ts';

/** Dependencies injected into `bindWorkbenchEvents` to wire DOM and CustomElement events cleanly. */
export interface BindWorkbenchEventsOptions {
  router: ClientRouter;
  store: ReactiveStore;
  getPlayer: () => PlaybackEngine;
  getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  getStreamLoaded: () => boolean;
  setSearchQuery: (q: string) => void;
  startDemoStream: (subtitleLine: string) => Promise<void>;
  onSelectTarget: (targetId: string) => void;
  onSelectBackend: (flavor: string) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  onPageHide: () => void;
  renderState: () => void;
  targetSelect: HTMLSelectElement | null;
  backendSelect: HTMLSelectElement | null;
}

/** Wires all workbench CustomElement, switcher, keyboard, and page-lifecycle listeners. */
export function bindWorkbenchEvents(opts: BindWorkbenchEventsOptions): void {
  document.addEventListener('sbc-navigate', (e) => {
    opts.router.navigate((e as CustomEvent<{ path?: string }>).detail?.path || '/');
    opts.renderState();
  });

  document.addEventListener('sbc-hero-action', async (e) => {
    const detail = (e as CustomEvent<{ action?: string; item?: WorkbenchSampleItem }>).detail;
    if (!detail?.item) return;

    if (detail.action === 'play' || detail.action === 'details') {
      opts.getPlayer().load(detail.item, { upNextItem: opts.getActiveItems()[1] ?? null });
      opts.router.navigate('/player');
      opts.renderState();
      await opts.startDemoStream(`Playing ${detail.item.title} via Shaka Player (MPEG-DASH)`);
    } else if (detail.action === 'watchlist') {
      opts.store.dispatch('WATCHLIST/TOGGLE', detail.item);
      opts.store.dispatch('NOTIFICATION/PUSH', { message: `Updated My List: ${detail.item.title}` });
    }
    opts.renderState();
  });

  document.addEventListener('sbc-select-item', async (e) => {
    const detail = (e as CustomEvent<{ item?: WorkbenchSampleItem }>).detail;
    if (!detail?.item) return;

    opts.getPlayer().load(detail.item);
    opts.router.navigate(`/items/${detail.item.id}`);
    opts.renderState();
    await opts.startDemoStream(`Playing ${detail.item.title} via Shaka Player (MPEG-DASH)`);
    opts.renderState();
  });

  document.addEventListener('sbc-search', (e) => {
    opts.setSearchQuery((e as CustomEvent<{ query?: string }>).detail?.query ?? '');
    opts.renderState();
  });

  document.addEventListener('sbc-player-action', async (e) => {
    await dispatchWorkbenchPlayerAction(
      opts.getPlayer(),
      (e as CustomEvent<WorkbenchPlayerActionDetail>).detail,
      opts.getStreamLoaded,
      opts.startDemoStream,
    );
    opts.renderState();
  });

  document.addEventListener('sbc-setting-change', (e) => {
    const detail = (e as CustomEvent<{ key?: string; value?: unknown }>).detail;
    if (detail?.key) opts.store.dispatch('SETTINGS/UPDATE', { [detail.key]: detail.value });
    opts.renderState();
  });

  document.addEventListener('sbc-dismiss-notification', (e) => {
    const detail = (e as CustomEvent<{ id?: string }>).detail;
    if (detail?.id) opts.store.dispatch('NOTIFICATION/DISMISS', detail.id);
    opts.renderState();
  });

  opts.targetSelect?.addEventListener('change', () => {
    if (opts.targetSelect) opts.onSelectTarget(opts.targetSelect.value);
  });

  opts.backendSelect?.addEventListener('change', () => {
    if (opts.backendSelect) opts.onSelectBackend(opts.backendSelect.value);
  });

  window.addEventListener('keydown', opts.onKeyDown);
  window.addEventListener('pagehide', opts.onPageHide);
  window.addEventListener('pageshow', () => {
    opts.router.resolveCurrent();
    opts.renderState();
  });
}
