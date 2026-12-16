import type { SubtitleCue } from '../types.ts';

/** Player-ready skip segment normalized from server ticks to whole seconds. */
export interface NormalizedMediaSegment {
  label: string;
  startSec: number;
  endSec: number;
}

/** Minimal runtime handle for a WASM `libass` subtitle renderer instance. */
export interface LibassRendererInstance {
  setTrack(assContent: string): void;
  setCurrentTime?(timeSec: number): void;
  resize?(): void;
  dispose(): void;
}

/** Bridge managing ASS/SSA subtitle track loading, sync timing, and ±ms delay offsets. */
export interface LibassSubtitleBridge {
  readonly backend: 'wasm-libass' | 'dom-fallback';
  loadAssTrack(assContent: string): boolean;
  syncTime(timeSec: number): void;
  setDelayOffsetMs(offsetMs: number): void;
  getDelayOffsetMs(): number;
  destroy(): void;
}

/**
 * Dependency-injected WASM `libass` (`JASSUB` / `JavascriptSubtitlesOctopus`) bridge
 * with live `±ms` subtitle sync delay adjustment and clean DOM fallback.
 */
export function createAssSubtitleRenderer(options: {
  factory?: ((assContent: string) => LibassRendererInstance) | null;
} = {}): LibassSubtitleBridge {
  const { factory = null } = options;
  let instance: LibassRendererInstance | null = null;
  let delayOffsetMs = 0;

  return Object.freeze({
    backend: factory ? 'wasm-libass' : 'dom-fallback',
    loadAssTrack(assContent: string): boolean {
      instance?.dispose();
      instance = null;
      if (!factory || !assContent.trim()) return false;
      instance = factory(assContent);
      instance.setTrack(assContent);
      return true;
    },
    syncTime(timeSec: number): void {
      const adjusted = Math.max(0, timeSec + delayOffsetMs / 1000);
      instance?.setCurrentTime?.(adjusted);
    },
    setDelayOffsetMs(offsetMs: number): void {
      delayOffsetMs = Number.isFinite(offsetMs) ? Math.max(-30_000, Math.min(30_000, offsetMs)) : 0;
    },
    getDelayOffsetMs: () => delayOffsetMs,
    destroy(): void {
      instance?.dispose();
      instance = null;
    },
  });
}

export function applySubtitleDelayOffset(
  cues: ReadonlyArray<SubtitleCue>,
  offsetMs: number,
): SubtitleCue[] {
  const deltaSec = (Number.isFinite(offsetMs) ? offsetMs : 0) / 1000;
  return cues.map((cue) => ({
    ...cue,
    startSec: Math.max(0, cue.startSec + deltaSec),
    endSec: Math.max(0, cue.endSec + deltaSec),
  }));
}

export function mergeDualSubtitleCues(
  primaryText: string | null,
  secondaryText: string | null,
): string {
  return [primaryText?.trim(), secondaryText?.trim()].filter(Boolean).join('\n');
}

/** Raw Jellyfin 10.10+ `/MediaSegments` record using 100-nanosecond server ticks. */
export interface RawJellyfinMediaSegment {
  Id?: string;
  Type?: string;
  StartTicks?: number;
  EndTicks?: number;
}

/**
 * Normalizes Jellyfin 10.10+ `/MediaSegments/{itemId}` records into
 * standard player `SkipSegment` entries (Intro, Recap, Outro, Commercial).
 */
export function normalizeMediaSegments(
  segments: ReadonlyArray<RawJellyfinMediaSegment>,
): NormalizedMediaSegment[] {
  return segments
    .filter((s) => typeof s.StartTicks === 'number' && typeof s.EndTicks === 'number' && s.EndTicks > s.StartTicks)
    .map((s) => {
      const kind = String(s.Type || 'Intro');
      return {
        label: `Skip ${kind}`,
        startSec: Math.round((s.StartTicks ?? 0) / 10_000_000),
        endSec: Math.round((s.EndTicks ?? 0) / 10_000_000),
      };
    });
}

export function buildExternalPlayerUrl(
  player: 'vlc' | 'mpv' | 'infuse',
  streamUrl: string,
): string {
  if (player === 'vlc') return `vlc://${streamUrl}`;
  if (player === 'mpv') return `mpv://${streamUrl}`;
  return `infuse://x-callback-url/play?url=${encodeURIComponent(streamUrl)}`;
}
