/**
 * Clean-room Binary `.bif` (Base Index Frame) Trickplay Parser & Builder.
 */

export const BIF_MAGIC = new Uint8Array([0x89, 0x42, 0x49, 0x46, 0x0d, 0x0a, 0x1a, 0x0a]);
const BIF_HEADER_SIZE = 64;
const BIF_INDEX_ENTRY_SIZE = 8;
const BIF_EOF_SENTINEL = 0xffffffff;

export interface BifFrameMeta {
  index: number;
  timestampMs: number;
  timestampSec: number;
  offset: number;
  length: number;
}

export interface BifFrame extends BifFrameMeta {
  data: Uint8Array;
}

export interface ParsedBif {
  readonly version: number;
  readonly imageCount: number;
  readonly timestampMultiplierMs: number;
  readonly frames: readonly BifFrameMeta[];
  getFrameAt(positionSec: number): BifFrame | null;
}

export function parseBif(input: Uint8Array | ArrayBuffer | ArrayBufferView): ParsedBif {
  const bytes =
    input instanceof Uint8Array
      ? input
      : input instanceof ArrayBuffer
        ? new Uint8Array(input)
        : ArrayBuffer.isView(input)
          ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
          : null;

  if (!bytes || bytes.byteLength < BIF_HEADER_SIZE + BIF_INDEX_ENTRY_SIZE) {
    throw new Error('Invalid BIF buffer: file too small to contain header and index.');
  }
  const safeBytes = bytes;
  for (let i = 0; i < BIF_MAGIC.length; i += 1) {
    if (bytes[i] !== BIF_MAGIC[i]) {
      throw new Error('Invalid BIF buffer: magic header mismatch.');
    }
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const version = view.getUint32(8, true);
  const imageCount = view.getUint32(12, true);
  const rawMultiplier = view.getUint32(16, true);
  const timestampMultiplierMs = rawMultiplier === 0 ? 1000 : rawMultiplier;

  const indexTableEnd = BIF_HEADER_SIZE + (imageCount + 1) * BIF_INDEX_ENTRY_SIZE;
  if (bytes.byteLength < indexTableEnd) {
    throw new Error('Invalid BIF buffer: truncated index table.');
  }

  const entries: Array<{ timestamp: number; offset: number }> = [];
  for (let i = 0; i <= imageCount; i += 1) {
    const pos = BIF_HEADER_SIZE + i * BIF_INDEX_ENTRY_SIZE;
    entries.push({ timestamp: view.getUint32(pos, true), offset: view.getUint32(pos + 4, true) });
  }
  if (entries[imageCount]?.timestamp !== BIF_EOF_SENTINEL) {
    throw new Error('Invalid BIF buffer: missing EOF sentinel entry (0xffffffff).');
  }

  const frames: BifFrameMeta[] = [];
  for (let i = 0; i < imageCount; i += 1) {
    const curr = entries[i]!;
    const next = entries[i + 1]!;
    if (curr.offset > next.offset || next.offset > bytes.byteLength) {
      throw new Error(`Invalid BIF frame bounds at index ${i}: [${curr.offset}, ${next.offset}].`);
    }
    frames.push({
      index: i,
      timestampMs: curr.timestamp * timestampMultiplierMs,
      timestampSec: (curr.timestamp * timestampMultiplierMs) / 1000,
      offset: curr.offset,
      length: next.offset - curr.offset,
    });
  }

  function getFrameAt(positionSec: number): BifFrame | null {
    if (frames.length === 0) return null;
    const targetMs = Math.max(0, Number(positionSec || 0) * 1000);
    let lo = 0;
    let hi = frames.length - 1;
    let best = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if ((frames[mid]?.timestampMs ?? Infinity) <= targetMs) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    const meta = frames[best]!;
    return { ...meta, data: safeBytes.subarray(meta.offset, meta.offset + meta.length) };
  }

  return Object.freeze({
    version,
    imageCount,
    timestampMultiplierMs,
    frames: Object.freeze(frames),
    getFrameAt,
  });
}

export interface BifBuildFrameInput {
  timestampIndex?: number;
  data: Uint8Array;
}

export function buildBifBuffer(
  frames: ReadonlyArray<BifBuildFrameInput> = [],
  { timestampMultiplierMs = 1000 } = {},
): Uint8Array {
  const dataStart = BIF_HEADER_SIZE + (frames.length + 1) * BIF_INDEX_ENTRY_SIZE;
  let totalDataBytes = 0;
  for (const frame of frames) totalDataBytes += frame.data.byteLength;

  const out = new Uint8Array(dataStart + totalDataBytes);
  const view = new DataView(out.buffer);
  out.set(BIF_MAGIC, 0);
  view.setUint32(8, 0, true);
  view.setUint32(12, frames.length, true);
  view.setUint32(16, timestampMultiplierMs, true);

  let cursor = dataStart;
  for (let i = 0; i < frames.length; i += 1) {
    const frame = frames[i]!;
    const pos = BIF_HEADER_SIZE + i * BIF_INDEX_ENTRY_SIZE;
    view.setUint32(pos, frame.timestampIndex ?? i, true);
    view.setUint32(pos + 4, cursor, true);
    out.set(frame.data, cursor);
    cursor += frame.data.byteLength;
  }

  const eofPos = BIF_HEADER_SIZE + frames.length * BIF_INDEX_ENTRY_SIZE;
  view.setUint32(eofPos, BIF_EOF_SENTINEL, true);
  view.setUint32(eofPos + 4, cursor, true);
  return out;
}
