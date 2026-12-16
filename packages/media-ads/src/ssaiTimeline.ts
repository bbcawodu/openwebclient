/** Stitched SSAI ad pod interval in stream seconds (`startSec < endSec`). */
export interface SsaiAdRange {
  id: string;
  startSec: number;
  endSec: number;
  watched?: boolean;
}

/** Bidirectional content/stream timeline mapper enforcing unwatched SSAI seek locks. */
export interface SsaiTimeline {
  readonly ranges: readonly SsaiAdRange[];
  contentToStreamTime(contentSec: number): number;
  streamToContentTime(streamSec: number): number;
  getAdRangeAtStreamTime(streamSec: number): SsaiAdRange | null;
  clampSeekOutsideAdBreak(fromStreamSec: number, targetStreamSec: number): {
    streamSec: number;
    blockedByAd: SsaiAdRange | null;
  };
  markRangeWatched(rangeId: string): void;
  getContentDuration(totalStreamDurationSec: number): number;
}

/**
 * Bidirectional SSAI stitched-timeline translator mapping content time <-> stitched stream time
 * and enforcing mid-roll ad seek-lock guardrails when scrubbing past unwatched pods.
 */
export function createSsaiTimeline(initialRanges: ReadonlyArray<SsaiAdRange> = []): SsaiTimeline {
  const ranges: SsaiAdRange[] = initialRanges
    .filter((r) => Number.isFinite(r.startSec) && Number.isFinite(r.endSec) && r.endSec > r.startSec)
    .map((r) => ({ ...r, watched: Boolean(r.watched) }))
    .sort((a, b) => a.startSec - b.startSec);

  function getAdRangeAtStreamTime(streamSec: number): SsaiAdRange | null {
    const t = Math.max(0, Number(streamSec) || 0);
    return ranges.find((r) => t >= r.startSec && t < r.endSec) ?? null;
  }

  function streamToContentTime(streamSec: number): number {
    const t = Math.max(0, Number(streamSec) || 0);
    let adOffset = 0;

    for (const r of ranges) {
      if (t >= r.endSec) {
        adOffset += r.endSec - r.startSec;
      } else if (t > r.startSec) {
        adOffset += t - r.startSec;
        break;
      } else {
        break;
      }
    }

    return Math.max(0, Number((t - adOffset).toFixed(3)));
  }

  function contentToStreamTime(contentSec: number): number {
    let streamTime = Math.max(0, Number(contentSec) || 0);
    for (const r of ranges) {
      if (streamTime >= r.startSec) {
        streamTime += r.endSec - r.startSec;
      } else {
        break;
      }
    }
    return Number(streamTime.toFixed(3));
  }

  function clampSeekOutsideAdBreak(
    fromStreamSec: number,
    targetStreamSec: number,
  ): { streamSec: number; blockedByAd: SsaiAdRange | null } {
    const from = Math.max(0, Number(fromStreamSec) || 0);
    const target = Math.max(0, Number(targetStreamSec) || 0);

    // Seeking inside an active ad break snaps back to current ad position
    const currentAd = getAdRangeAtStreamTime(from);
    if (currentAd && !currentAd.watched) {
      return { streamSec: from, blockedByAd: currentAd };
    }

    // Forward seek skipping over an unwatched mid-roll snaps to that pod's start
    if (target > from) {
      const skippedPod = ranges.find(
        (r) => !r.watched && r.startSec >= from && r.startSec < target,
      );
      if (skippedPod) {
        return { streamSec: skippedPod.startSec, blockedByAd: skippedPod };
      }
    }

    // Direct land inside an unwatched ad pod snaps to pod start
    const landingAd = getAdRangeAtStreamTime(target);
    if (landingAd && !landingAd.watched) {
      return { streamSec: landingAd.startSec, blockedByAd: landingAd };
    }

    return { streamSec: target, blockedByAd: null };
  }

  function markRangeWatched(rangeId: string): void {
    const target = ranges.find((r) => r.id === rangeId);
    if (target) target.watched = true;
  }

  function getContentDuration(totalStreamDurationSec: number): number {
    const totalAds = ranges.reduce((sum, r) => sum + (r.endSec - r.startSec), 0);
    return Math.max(0, Number((Math.max(0, totalStreamDurationSec) - totalAds).toFixed(3)));
  }

  return Object.freeze({
    ranges,
    contentToStreamTime,
    streamToContentTime,
    getAdRangeAtStreamTime,
    clampSeekOutsideAdBreak,
    markRangeWatched,
    getContentDuration,
  });
}
