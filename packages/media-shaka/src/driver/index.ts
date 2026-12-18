export {
  findBufferedGapJumpTarget,
  type BufferedTimeRangesLike,
} from './gapRecovery.ts';
export {
  createVideoElementDriver,
  type CreateVideoElementDriverOptions,
} from './createVideoElementDriver.ts';
export {
  createTizenAvPlayDriver,
  type TizenAvPlayApiLike,
  type TizenAvPlayDriver,
  type TizenAvPlayListener,
} from './tizenAvPlayDriver.ts';
export {
  NATIVE_HTML5_STREAM_ENGINE,
  createStreamEngineRegistry,
  isAdaptiveManifestUrl,
  type AdaptiveStreamEngine,
  type StreamEngineAttachContext,
  type StreamEngineRegistry,
  type StreamSourceDescriptor,
} from './streamEngineContract.ts';
export {
  attachStreamToVideo,
  type AttachStreamOptions,
  type EngineFactoryFn,
} from './streamLoader.ts';
export {
  attemptAutoplayWithFallback,
  createGapJumpGuard,
  createStallWatchdog,
  type AutoplayAttemptResult,
  type GapJumpGuard,
  type StallWatchdog,
} from './playbackResilience.ts';
