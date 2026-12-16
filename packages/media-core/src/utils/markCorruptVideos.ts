/** Raw stream source candidate inspected for missing URLs or backend playback errors. */
export interface VideoSourceCandidate {
  url?: string;
  errorName?: string;
  corruptVideo?: boolean;
  [key: string]: unknown;
}

/** Quarantine summary partitioning tagged sources from playable valid sources. */
export interface QuarantineVideosResult {
  sources: Array<VideoSourceCandidate & { corruptVideo: boolean }>;
  validSources: Array<VideoSourceCandidate & { corruptVideo: boolean }>;
  allCorrupted: boolean;
}

export function markCorruptVideos(
  videoSources: ReadonlyArray<VideoSourceCandidate | null | undefined> | unknown,
  episodeId = 'unknown',
): QuarantineVideosResult {
  if (!Array.isArray(videoSources)) {
    return { sources: [], validSources: [], allCorrupted: true };
  }

  const sources = videoSources.map((source) => {
    const rec = source && typeof source === 'object' ? (source as VideoSourceCandidate) : {};
    const isCorrupt =
      !source ||
      typeof source !== 'object' ||
      typeof rec.url !== 'string' ||
      !rec.url.trim() ||
      Boolean(rec.errorName);

    return {
      ...rec,
      corruptVideo: isCorrupt,
    };
  });

  const validSources = sources.filter((source) => !source.corruptVideo);
  const allCorrupted = sources.length > 0 && validSources.length === 0;

  if (allCorrupted) {
    console.error(
      `ALL VIDEOS CORRUPTED ERROR: All videos are corrupted for episode with id: ${episodeId}`,
    );
  }

  return { sources, validSources, allCorrupted };
}
