export function createTrickplayIndex(cues = []) {
  const sorted = [...cues].sort((a, b) => a.startSec - b.startSec);

  function getThumbnailAt(positionSec) {
    for (const cue of sorted) {
      if (positionSec >= cue.startSec && positionSec < cue.endSec) {
        return cue;
      }
    }
    return null;
  }

  return Object.freeze({ cues: sorted, getThumbnailAt });
}

export function createInitialPlaybackState(deviceContext) {
  const profile = deviceContext?.playbackProfile || {
    maxBitrateKbps: 12000,
    bufferGoalSec: 20,
    gapJumpToleranceSec: 0.4,
    lowMemoryMode: false,
    drmSystems: ['com.widevine.alpha'],
  };

  return {
    status: 'idle',
    item: null,
    positionSec: 0,
    durationSec: 0,
    playbackRate: 1,
    playMethod: 'DirectStream',
    streamUrl: null,
    audioTrack: 'en-US',
    audioTracks: ['en-US'],
    subtitleTrack: 'off',
    subtitleTracks: ['off', 'en-US'],
    subtitleStyle: {
      fontSize: 'medium',
      backgroundOpacity: 0.75,
      edgeStyle: 'drop-shadow',
    },
    isLive: false,
    activeSkipSegment: null,
    activeAdBreak: null,
    upNextItem: null,
    upNextCountdownSec: 0,
    activeStreams: 0,
    hardwareConfig: {
      maxBitrateKbps: profile.maxBitrateKbps,
      bufferGoalSec: profile.bufferGoalSec,
      gapJumpToleranceSec: profile.gapJumpToleranceSec,
      lowMemoryMode: profile.lowMemoryMode,
      preferredDrm: profile.drmSystems?.[0] || null,
    },
  };
}
