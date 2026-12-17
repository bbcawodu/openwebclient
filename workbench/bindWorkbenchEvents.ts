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
  playItem: (item: WorkbenchSampleItem) => Promise<void>;
  onSelectCategory: (category: string) => void;
  onSelectScale?: (scale: number) => void;
  onSelectComic: (comicId: string) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  onPageHide: () => void;
  renderState: () => void;
  browseFilters: HTMLElement | null;
  browseScale?: HTMLElement | null;
  comicPicker: HTMLElement | null;
}

/** Wires all workbench CustomElement, category filter, comic picker, keyboard, and page-lifecycle listeners. */
export function bindWorkbenchEvents(opts: BindWorkbenchEventsOptions): void {
  document.addEventListener('sbc-navigate', (e) => {
    opts.router.navigate((e as CustomEvent<{ path?: string }>).detail?.path || '/');
    opts.renderState();
  });

  document.addEventListener('sbc-hero-action', async (e) => {
    const detail = (e as CustomEvent<{ action?: string; item?: WorkbenchSampleItem }>).detail;
    if (!detail?.item) return;

    if (detail.action === 'play' || detail.action === 'details') {
      await opts.playItem(detail.item);
    } else if (detail.action === 'watchlist') {
      opts.store.dispatch('WATCHLIST/TOGGLE', detail.item);
      opts.store.dispatch('NOTIFICATION/PUSH', { message: `Updated My List: ${detail.item.title}` });
      opts.renderState();
    }
  });

  document.addEventListener('sbc-select-item', async (e) => {
    const detail = (e as CustomEvent<{ item?: WorkbenchSampleItem }>).detail;
    if (!detail?.item) return;

    await opts.playItem(detail.item);
  });

  document.addEventListener('sbc-livetv-action', async (e) => {
    const detail = (e as CustomEvent<{ action?: string; channelId?: string; streamUrl?: string; name?: string }>).detail;
    if (detail?.action !== 'tune' || !detail.streamUrl) return;

    await opts.playItem({
      id: detail.channelId || 'live-iptv',
      title: detail.name || 'Live IPTV Channel',
      kind: 'LIVE IPTV',
      category: 'live',
      rating: 'NR',
      year: 2026,
      durationSec: 0,
      durationLabel: 'LIVE',
      isLive: true,
      streamUrl: detail.streamUrl,
      streamFormat: 'hls',
      synopsis: 'Live 24/7 public IPTV HLS broadcast stream played natively via OpenClient Shaka Player.',
    });
  });

  document.addEventListener('sbc-search', (e) => {
    opts.setSearchQuery((e as CustomEvent<{ query?: string }>).detail?.query ?? '');
    opts.renderState();
  });

  document.addEventListener('sbc-player-action', async (e) => {
    const active = opts.getActiveItems()[0];
    await dispatchWorkbenchPlayerAction(
      opts.getPlayer(),
      (e as CustomEvent<WorkbenchPlayerActionDetail>).detail,
      opts.getStreamLoaded,
      async () => {
        if (active) await opts.playItem(active);
      },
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

  opts.browseFilters?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button[data-category]');
    if (btn?.dataset['category']) opts.onSelectCategory(btn.dataset['category']);
  });

  opts.browseScale?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button[data-scale]');
    const n = Number(btn?.dataset['scale']);
    if (Number.isFinite(n) && n > 0) opts.onSelectScale?.(n);
  });

  opts.comicPicker?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button[data-comic]');
    if (btn?.dataset['comic']) opts.onSelectComic(btn.dataset['comic']);
  });

  window.addEventListener('keydown', opts.onKeyDown);
  window.addEventListener('pagehide', opts.onPageHide);
  window.addEventListener('pageshow', () => {
    opts.router.resolveCurrent();
    opts.renderState();
  });
}
