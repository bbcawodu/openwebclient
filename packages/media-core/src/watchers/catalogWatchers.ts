import type { Unsubscribe } from '@openwebclient/core/types';

/** Store state slice watched to trigger episode metadata and stream manifest fetches. */
export interface CatalogWatcherStateLike {
  route?: { params?: { episodeId?: string } };
  selectedItemId?: string;
  catalog?: { currentEpisode?: { id?: string } | null };
  currentEpisode?: { id?: string } | null;
  userReady?: boolean;
}

/** Minimal reactive store contract required to install catalog watcher subscriptions. */
export interface CatalogWatcherContext {
  subscribe(listener: (state: CatalogWatcherStateLike) => void): Unsubscribe;
  dispatch(actionType: string, payload?: unknown): unknown;
  getState?(): CatalogWatcherStateLike;
}

export function episodeSlugRequiredStateValidate(
  state?: CatalogWatcherStateLike | null,
): boolean {
  return Boolean(state?.route?.params?.episodeId || state?.selectedItemId);
}

export function episodeVideosRequiredStateValidate(
  state?: CatalogWatcherStateLike | null,
): boolean {
  return Boolean(
    (state?.catalog?.currentEpisode?.id || state?.currentEpisode?.id) &&
      state?.userReady !== false,
  );
}

export function setCatalogWatchers(context: CatalogWatcherContext) {
  if (!context || typeof context.subscribe !== 'function' || typeof context.dispatch !== 'function') {
    throw new TypeError(
      'setCatalogWatchers: context must provide subscribe() and dispatch()',
    );
  }

  let lastEpisodeSlug: string | null = null;
  let lastEpisodeId: string | null = null;
  const unsubscribers: Unsubscribe[] = [];

  function watchThenGetCurrentEpisodeMetadata(state: CatalogWatcherStateLike): void {
    if (!episodeSlugRequiredStateValidate(state)) return;
    const slug = state?.route?.params?.episodeId ?? state?.selectedItemId ?? null;
    if (!slug || slug === lastEpisodeSlug) return;
    lastEpisodeSlug = slug;
    context.dispatch('CATALOG/FETCH_EPISODE', {
      contentId: slug,
      episodeToGet: 'currentEpisode',
    });
  }

  function watchThenGetCurrentEpisodeVideos(state: CatalogWatcherStateLike): void {
    if (!episodeVideosRequiredStateValidate(state)) return;
    const episodeId = state?.catalog?.currentEpisode?.id ?? state?.currentEpisode?.id ?? null;
    if (!episodeId || episodeId === lastEpisodeId) return;
    lastEpisodeId = episodeId;
    context.dispatch('CATALOG/FETCH_VIDEOS', {
      episodeId,
      episodeToGet: 'currentEpisode',
    });
  }

  return Object.freeze({
    name: 'video-player-catalog-watchers',

    install() {
      unsubscribers.push(context.subscribe(watchThenGetCurrentEpisodeMetadata));
      unsubscribers.push(context.subscribe(watchThenGetCurrentEpisodeVideos));
      if (typeof context.getState === 'function') {
        const current = context.getState();
        watchThenGetCurrentEpisodeMetadata(current);
        watchThenGetCurrentEpisodeVideos(current);
      }
    },

    destroy() {
      while (unsubscribers.length > 0) {
        const unsub = unsubscribers.pop();
        if (typeof unsub === 'function') unsub();
      }
    },
  });
}
