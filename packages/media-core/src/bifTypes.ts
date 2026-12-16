/** Indexed metadata for a single trickplay thumbnail entry in a binary `.bif` archive. */
export interface BifFrameMeta {
  index: number;
  timestampMs: number;
  timestampSec: number;
  offset: number;
  length: number;
}

/** Resolved `.bif` trickplay thumbnail frame pairing index metadata with image bytes. */
export interface BifFrame extends BifFrameMeta {
  data: Uint8Array;
}

/** Parsed binary `.bif` trickplay index supporting binary-search frame lookup by playback seconds. */
export interface ParsedBif {
  readonly version: number;
  readonly imageCount: number;
  readonly timestampMultiplierMs: number;
  readonly frames: readonly BifFrameMeta[];
  getFrameAt(positionSec: number): BifFrame | null;
}

/** Input thumbnail frame payload accepted by `buildBifBuffer`. */
export interface BifBuildFrameInput {
  timestampIndex?: number;
  data: Uint8Array;
}
