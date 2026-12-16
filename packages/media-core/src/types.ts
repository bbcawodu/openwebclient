import type { MediaItem, PlaybackInfoResult, SkipSegment } from '@openwebclient/backend-contract/types';

/** Timed subtitle cue interval in playback seconds (`startSec < endSec`). */
export interface SubtitleCue {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
}

/** User-configurable closed-caption appearance settings mapped to CSS overlay styles. */
export interface SubtitleStyleOptions {
  fontSize?: 'small' | 'medium' | 'large' | string;
  backgroundOpacity?: number;
  edgeStyle?: 'none' | 'drop-shadow' | 'outline' | string;
  color?: string;
}

/** Scrubbing thumbnail cue range in seconds with an optional sprite URL. */
export interface TrickplayCue {
  startSec: number;
  endSec: number;
  spriteUrl?: string;
  [key: string]: unknown;
}

/** Device-derived playback ceiling for bitrate (Kbps), buffering, and DRM preference. */
export interface PlaybackHardwareConfig {
  maxBitrateKbps: number;
  bufferGoalSec: number;
  gapJumpToleranceSec: number;
  lowMemoryMode: boolean;
  preferredDrm: string | null;
}

/** Complete immutable state snapshot of the media playback engine. */
export interface PlaybackState {
  status: string;
  item: (Partial<MediaItem> & { id: string; skipSegments?: SkipSegment[] }) | null;
  positionSec: number;
  durationSec: number;
  playbackRate: number;
  playMethod: string;
  streamUrl: string | null;
  audioTrack: string;
  audioTracks: string[];
  subtitleTrack: string;
  subtitleTracks: string[];
  subtitleStyle: SubtitleStyleOptions;
  isLive: boolean;
  activeSkipSegment: SkipSegment | null;
  activeAdBreak: Record<string, unknown> | null;
  upNextItem: Record<string, unknown> | null;
  upNextCountdownSec: number;
  activeStreams: number;
  hardwareConfig: PlaybackHardwareConfig;
}

/** Optional stream concurrency, up-next item, and backend playback info passed to `load()`. */
export interface LoadPlaybackOptions {
  activeStreams?: number;
  upNextItem?: Record<string, unknown> | null;
  playbackInfo?: Partial<PlaybackInfoResult> | null;
}

/** Core playback state machine exposing transport, track selection, ad breaks, and skip cues. */
export interface PlaybackEngine {
  getState(): PlaybackState;
  load(item: Partial<MediaItem> & { id: string }, options?: LoadPlaybackOptions): PlaybackState;
  play(): PlaybackState;
  pause(): PlaybackState;
  seek(targetSec: number): PlaybackState;
  skipActiveSegment(): PlaybackState;
  stop(): PlaybackState;
  startAdBreak(adBreak: Record<string, unknown>): PlaybackState;
  endAdBreak(): PlaybackState;
  setAudioTrack(track: string): PlaybackState;
  setSubtitleTrack(track: string): PlaybackState;
  setPlaybackRate(rate: number): PlaybackState;
  setSubtitleStyle(stylePatch: Partial<SubtitleStyleOptions>): PlaybackState;
  sendHeartbeat(): PlaybackState;
  complete(): PlaybackState;
}

/** Aggregated playback quality-of-service counters (startup latency, rebuffers, gap jumps). */
export interface QosMetrics {
  startupTimeMs: number | null;
  rebufferCount: number;
  rebufferDurationMs: number;
  gapJumpCount: number;
  activeEngine: string;
}

/** Uniform adapter surface implemented by adaptive streaming engines (Shaka, DASH, HLS). */
export interface StreamAdapterLike {
  engine?: string;
  selectAudioLanguage?(lang: string): void;
  selectTextTrack?(lang: string): void;
  getAudioLanguages?(): string[];
  getTextTracks?(): unknown[];
  getStats?(): unknown;
  destroy?(): Promise<void> | void;
}

/** License server URLs keyed by DRM scheme (Widevine, PlayReady, FairPlay, or custom map). */
export interface DrmConfigInput {
  widevineUrl?: string;
  playreadyUrl?: string;
  fairplayUrl?: string;
  servers?: Record<string, string>;
}

/** Structural subset of `HTMLVideoElement` required by playback drivers and DRM controllers. */
export interface VideoElementLike {
  src: string;
  currentTime: number;
  duration: number;
  playbackRate: number;
  buffered?: { length: number; start(i: number): number; end(i: number): number };
  load?(): void;
  play?(): Promise<void>;
  pause?(): void;
  setMediaKeys?(keys: unknown): Promise<void>;
  requestPictureInPicture?(): Promise<unknown>;
  addEventListener?(type: string, listener: (ev: unknown) => void): void;
  removeEventListener?(type: string, listener: (ev: unknown) => void): void;
}
