/**
 * Higher-order parametric episode selector generator (RFC-001 §5.3).
 * Generates symmetrical `currentEpisode*` and `nextEpisode*` selectors without
 * copy-paste, annotated with greppable symbol comments above every computed key.
 */
export function createEpisodeSelectors(episodeKey = 'currentEpisode') {
  const readSlot = (state) =>
    state?.catalog?.[episodeKey] ?? state?.[episodeKey] ?? null;

  return {
    // currentEpisode
    // nextEpisode
    [episodeKey]: function selectEpisodeSlot(state) {
      return readSlot(state);
    },

    // currentEpisodeId
    // nextEpisodeId
    [`${episodeKey}Id`]: function selectEpisodeId(state) {
      return readSlot(state)?.id ?? null;
    },

    // currentEpisodeTitle
    // nextEpisodeTitle
    [`${episodeKey}Title`]: function selectEpisodeTitle(state) {
      const slot = readSlot(state);
      if (!slot) return '';
      if (typeof slot.title === 'string') return slot.title;
      if (slot.title && typeof slot.title === 'object') {
        const locale = String(state?.locale || 'en-US').toLowerCase();
        return slot.title[locale] ?? Object.values(slot.title)[0] ?? '';
      }
      return '';
    },

    // currentEpisodeDuration
    // nextEpisodeDuration
    [`${episodeKey}Duration`]: function selectEpisodeDuration(state) {
      const duration = readSlot(state)?.durationSec ?? readSlot(state)?.duration;
      return Number.isFinite(duration) ? duration : null;
    },

    // currentEpisodeSynopsis
    // nextEpisodeSynopsis
    [`${episodeKey}Synopsis`]: function selectEpisodeSynopsis(state) {
      return readSlot(state)?.synopsis ?? '';
    },

    // currentEpisodeRating
    // nextEpisodeRating
    [`${episodeKey}Rating`]: function selectEpisodeRating(state) {
      return readSlot(state)?.rating ?? '';
    },

    // currentEpisodeThumbnail
    // nextEpisodeThumbnail
    [`${episodeKey}Thumbnail`]: function selectEpisodeThumbnail(state) {
      return readSlot(state)?.thumbnailUrl ?? readSlot(state)?.posterUrl ?? '';
    },
  };
}

export const episodeSelectors = Object.freeze({
  ...createEpisodeSelectors('currentEpisode'),
  ...createEpisodeSelectors('nextEpisode'),
});
