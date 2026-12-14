export function buildShakaConfig(profile = {}, drm = null) {
  const maxBitrateKbps = profile?.maxBitrateKbps || 12000;
  const bufferGoalSec = profile?.bufferGoalSec || 20;
  const gapTolSec = profile?.gapJumpToleranceSec ?? 0.5;
  const lowMemory = Boolean(profile?.lowMemoryMode);

  const config = {
    abr: {
      enabled: true,
      restrictions: {
        maxBandwidth: maxBitrateKbps * 1000,
      },
    },
    streaming: {
      bufferingGoal: bufferGoalSec,
      rebufferingGoal: lowMemory ? 2 : 3,
      bufferBehind: lowMemory ? 12 : 30,
      jumpLargeGaps: true,
      gapDetectionThreshold: gapTolSec,
      retryParameters: {
        maxAttempts: lowMemory ? 4 : 3,
        baseDelay: 500,
        backoffFactor: 2,
      },
    },
  };

  if (drm && typeof drm === 'object') {
    const servers = {};
    if (drm.widevineUrl) servers['com.widevine.alpha'] = drm.widevineUrl;
    if (drm.playreadyUrl) servers['com.microsoft.playready'] = drm.playreadyUrl;
    if (drm.fairplayUrl) servers['com.apple.fps.1_0'] = drm.fairplayUrl;
    if (drm.servers && typeof drm.servers === 'object') {
      Object.assign(servers, drm.servers);
    }
    if (Object.keys(servers).length > 0) {
      config.drm = { servers };
    }
  }

  return config;
}

export async function resolveShakaModule(explicitModule = null) {
  if (explicitModule) return explicitModule;
  if (typeof globalThis !== 'undefined' && globalThis.shaka?.Player) {
    return globalThis.shaka;
  }
  try {
    const imported = await import('shaka-player');
    const mod = imported?.default ?? imported;
    if (mod?.Player) return mod;
  } catch {
    // Caller falls back cleanly when Shaka is not installed in bare mode.
  }
  return null;
}
