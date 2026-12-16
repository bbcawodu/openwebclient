/** Normalized episode slot metadata stored under catalog state keys. */
export interface EpisodeSlotLike {
  id?: string;
  title?: string | Record<string, string>;
  durationSec?: number;
  duration?: number;
  synopsis?: string;
  rating?: string;
  thumbnailUrl?: string;
  posterUrl?: string;
}

/** Store state slice shape read by episode metadata selectors. */
export interface EpisodeSelectorStateLike {
  locale?: string;
  catalog?: Record<string, EpisodeSlotLike | null | undefined>;
  [key: string]: unknown;
}

export function createEpisodeSelectors<K extends string = 'currentEpisode'>(
  episodeKey: K = 'currentEpisode' as K,
) {
  const readSlot = (state?: EpisodeSelectorStateLike | null): EpisodeSlotLike | null =>
    (state?.catalog?.[episodeKey] ?? (state?.[episodeKey] as EpisodeSlotLike | null | undefined)) ??
    null;

  return {
    // currentEpisode
    // nextEpisode
    [episodeKey]: function selectEpisodeSlot(state?: EpisodeSelectorStateLike | null) {
      return readSlot(state);
    },

    // currentEpisodeId
    // nextEpisodeId
    [`${episodeKey}Id`]: function selectEpisodeId(state?: EpisodeSelectorStateLike | null): string | null {
      return readSlot(state)?.id ?? null;
    },

    // currentEpisodeTitle
    // nextEpisodeTitle
    [`${episodeKey}Title`]: function selectEpisodeTitle(state?: EpisodeSelectorStateLike | null): string {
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
    [`${episodeKey}Duration`]: function selectEpisodeDuration(
      state?: EpisodeSelectorStateLike | null,
    ): number | null {
      const duration = readSlot(state)?.durationSec ?? readSlot(state)?.duration;
      return typeof duration === 'number' && Number.isFinite(duration) ? duration : null;
    },

    // currentEpisodeSynopsis
    // nextEpisodeSynopsis
    [`${episodeKey}Synopsis`]: function selectEpisodeSynopsis(
      state?: EpisodeSelectorStateLike | null,
    ): string {
      return readSlot(state)?.synopsis ?? '';
    },

    // currentEpisodeRating
    // nextEpisodeRating
    [`${episodeKey}Rating`]: function selectEpisodeRating(
      state?: EpisodeSelectorStateLike | null,
    ): string {
      return readSlot(state)?.rating ?? '';
    },

    // currentEpisodeThumbnail
    // nextEpisodeThumbnail
    [`${episodeKey}Thumbnail`]: function selectEpisodeThumbnail(
      state?: EpisodeSelectorStateLike | null,
    ): string {
      return readSlot(state)?.thumbnailUrl ?? readSlot(state)?.posterUrl ?? '';
    },
  } as Record<string, (state?: EpisodeSelectorStateLike | null) => unknown>;
}

/** Prebuilt selector map reading `currentEpisode*` and `nextEpisode*` fields from state. */
export const episodeSelectors = Object.freeze({
  ...createEpisodeSelectors('currentEpisode'),
  ...createEpisodeSelectors('nextEpisode'),
});
