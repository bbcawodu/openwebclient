export function findBufferedGapJumpTarget(
  buffered,
  currentTime,
  gapJumpToleranceSec = 0.8,
) {
  if (!buffered || typeof buffered.length !== 'number' || buffered.length === 0) {
    return null;
  }

  for (let i = 0; i < buffered.length; i += 1) {
    const start = buffered.start(i);
    const end = buffered.end(i);
    if (currentTime >= start && currentTime < end - 0.05) {
      return null;
    }
  }

  let candidate = null;
  for (let i = 0; i < buffered.length; i += 1) {
    const start = buffered.start(i);
    const gap = start - currentTime;
    if (gap > 0 && gap <= gapJumpToleranceSec) {
      if (candidate === null || start < candidate) {
        candidate = start;
      }
    }
  }
  return candidate !== null ? Number((candidate + 0.02).toFixed(3)) : null;
}
