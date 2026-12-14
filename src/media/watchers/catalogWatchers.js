/**
 * Named reactive state-graph watchers for media catalog orchestration (RFC-001 §4.4).
 * Every transition pairs a named readiness validator (`*RequiredStateValidate`)
 * with a named guarded handler (`watchThen*`) and deterministic `destroy()` cleanup.
 */
export function episodeSlugRequiredStateValidate(state) {
  return Boolean(state?.route?.params?.episodeId || state?.selectedItemId);
}

export function episodeVideosRequiredStateValidate(state) {
  return Boolean(
    (state?.catalog?.currentEpisode?.id || state?.currentEpisode?.id) &&
      state?.userReady !== false,
  );
}

export function setCatalogWatchers(context) {
  if (!context || typeof context.subscribe !== 'function' || typeof context.dispatch !== 'function') {
    throw new TypeError(
      'setCatalogWatchers: context must provide subscribe() and dispatch()',
    );
  }

  let lastEpisodeSlug = null;
  let lastEpisodeId = null;
  const unsubscribers = [];

  function watchThenGetCurrentEpisodeMetadata(state) {
    if (!episodeSlugRequiredStateValidate(state)) {
      return;
    }
    const slug = state?.route?.params?.episodeId ?? state?.selectedItemId;
    if (slug === lastEpisodeSlug) {
      return;
    }
    lastEpisodeSlug = slug;
    context.dispatch('CATALOG/FETCH_EPISODE', {
      contentId: slug,
      episodeToGet: 'currentEpisode',
    });
  }

  function watchThenGetCurrentEpisodeVideos(state) {
    if (!episodeVideosRequiredStateValidate(state)) {
      return;
    }
    const episodeId = state?.catalog?.currentEpisode?.id ?? state?.currentEpisode?.id;
    if (episodeId === lastEpisodeId) {
      return;
    }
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
        if (typeof unsub === 'function') {
          unsub();
        }
      }
    },
  });
}
