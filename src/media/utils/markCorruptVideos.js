/**
 * Defensive corruption quarantine for upstream video source arrays (RFC-001 §8.4).
 * Marks malformed candidates instead of crashing playback, logging a loud diagnostic
 * only when zero healthy candidates survive.
 */
export function markCorruptVideos(videoSources, episodeId = 'unknown') {
  if (!Array.isArray(videoSources)) {
    return { sources: [], validSources: [], allCorrupted: true };
  }

  const sources = videoSources.map((source) => {
    const isCorrupt =
      !source ||
      typeof source !== 'object' ||
      typeof source.url !== 'string' ||
      !source.url.trim() ||
      Boolean(source.errorName);

    return {
      ...source,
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

  return {
    sources,
    validSources,
    allCorrupted,
  };
}
