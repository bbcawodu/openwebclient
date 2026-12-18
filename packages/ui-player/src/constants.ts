import type { SkipSegment } from '@openwebclient/backend-contract/types';
import type { ParsedBif } from '@openwebclient/media-core/bifParser';
import type { LibassSubtitleBridge } from '@openwebclient/media-core/jellyfin/assRendererBridge';
import type { QosMetrics, SubtitleCue, SubtitleStyleOptions } from '@openwebclient/media-core/types';
import type { BifThumbPreviewController } from './bifThumbPreview.ts';
import type { PlayerElements } from './template.ts';

/** Structural playback driver contract consumed by `SbcVideoPlayer` UI sync helpers. */
export interface PlayerDriverLike {
  getQos(): QosMetrics;
  getActiveAdapter(): { getStats?(): unknown } | null;
  setRate(rate: number): number;
  selectAudioTrack(lang: string): void;
  selectTextTrack(lang: string): void;
  requestPictureInPicture(): Promise<boolean>;
  loadStream(opts: Record<string, unknown>): Promise<{
    activeEngine: string;
    streamUrl: string;
    adapter: {
      getAudioLanguages?(): string[];
      getTextTracks?(): ReadonlyArray<{ language?: string; label?: string | null; originalTextId?: string | null }>;
    } | null;
  }>;
  destroy(): void;
}

/** Internal host contract shared between `SbcVideoPlayer` and its event/loader controllers. */
export interface VideoPlayerHostLike extends EventTarget {
  _els: PlayerElements | null;
  _driver: PlayerDriverLike | null;
  _streamGatewayUrl?: string | null;
  _state: PlayerViewState;
  _cues: SubtitleCue[];
  _liveStartPosSec?: number | null;
  _streamTextTracks?: string[];
  _subtitleDiag?: SubtitleDiagnostics;
  _subtitleLoadError?: { kind: 'fetch-error' | 'parse-error' | 'render-error'; message: string } | null;
  _unbindTracks?: (() => void) | null;
  _skipSegments?: SkipSegment[];
  _autoSkipIntros?: boolean;
  _assBridge?: LibassSubtitleBridge | null;
  _bif: ParsedBif | null;
  _bifPreview: BifThumbPreviewController;
  _qos: QosMetrics | null;
  _errorMessage: string;
  _showQos?: boolean;
  loadMedia?(options: Record<string, unknown>): Promise<unknown>;
  ensureDom(): void;
  updateTimeline(): void;
  updateCaption(): void;
  updateStatusAndButtons(): void;
  updateBanners(): void;
  updateQos(): void;
  updateView(): void;
}

/** Content rating badge code, advisory descriptors, and display window in seconds. */
export interface ContentRatingAdvisory {
  rating?: string;
  descriptors?: readonly string[];
  visibleSec?: number;
}

/** Diagnostic classification distinguishing missing subtitle sources from fetch, parse, or render failures. */
export type SubtitleStatusKind =
  | 'off'
  | 'active-cues'
  | 'active-native'
  | 'active-ass'
  | 'source-unavailable'
  | 'fetch-error'
  | 'parse-error'
  | 'render-error';

/** Structured subtitle pipeline status surfaced in UI diagnostics and `sbc-subtitle-status` events. */
export interface SubtitleDiagnostics {
  readonly status: SubtitleStatusKind;
  readonly track: string;
  readonly message: string;
  readonly cueCount: number;
  readonly sourceKind: 'none' | 'sidecar-vtt' | 'sidecar-ass' | 'embedded-stream';
}

/** Idle default subtitle diagnostics state when captions are turned off. */
export const DEFAULT_SUBTITLE_DIAGNOSTICS: SubtitleDiagnostics = Object.freeze({
  status: 'off',
  track: 'off',
  message: '',
  cueCount: 0,
  sourceKind: 'none',
});

/** Renderable view state synchronized into `SbcVideoPlayer` shadow DOM controls. */
export interface PlayerViewState {
  status: string;
  item?: { id?: string; title?: string; rating?: string; [key: string]: unknown } | null;
  positionSec: number;
  durationSec: number;
  playbackRate: number;
  playMethod: string;
  audioTrack: string;
  audioTracks: string[];
  subtitleTrack: string;
  subtitleTracks: string[];
  subtitleStyle: SubtitleStyleOptions;
  isLive: boolean;
  liveEdgeSec?: number | null;
  contentRating?: ContentRatingAdvisory | null;
  activeSkipSegment: SkipSegment | null;
  activeAdBreak: { remainingSec?: number; [key: string]: unknown } | null;
  upNextItem: { id?: string; title?: string; [key: string]: unknown } | null;
  upNextCountdownSec: number;
}

/** Initial idle `PlayerViewState` defaults applied before any media stream is loaded. */
export const DEFAULT_PLAYER_STATE: PlayerViewState = Object.freeze({
  status: 'idle',
  item: { title: 'No Media Loaded' },
  positionSec: 0,
  durationSec: 0,
  playbackRate: 1,
  playMethod: 'DirectStream',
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
  liveEdgeSec: null,
  contentRating: null,
  activeSkipSegment: null,
  activeAdBreak: null,
  upNextItem: null,
  upNextCountdownSec: 0,
});
