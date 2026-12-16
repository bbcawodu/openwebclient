/**
 * Clean-room, zero-dependency ZIP archive reader for `.cbz` and `.epub`.
 * Uses Web `DecompressionStream('deflate-raw')` for method-8 Deflate entries (browser & Node 22+).
 */

const SIG_LOCAL = 0x04034b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_EOCD = 0x06054b50;

/** Indexed file entry within a parsed ZIP archive with lazy byte and UTF-8 text readers. */
export interface ZipEntry {
  readonly name: string;
  readonly method: number;
  readonly compressedSize: number;
  readonly uncompressedSize: number;
  readBytes(): Promise<Uint8Array>;
  readText(): Promise<string>;
}

/** Parsed ZIP archive providing ordered entry iteration and sanitized path lookup. */
export interface ZipArchive {
  readonly entries: ReadonlyArray<ZipEntry>;
  get(name: string): ZipEntry | undefined;
}

export function sanitizeZipPath(rawName: string): string {
  const normalized = rawName.replace(/\\/g, '/').replace(/^\/+/, '');
  const parts = normalized.split('/').filter(Boolean);
  if (parts.some((p) => p === '..')) {
    throw new Error(`Unsafe ZIP entry path rejected: ${rawName}`);
  }
  return parts.join('/');
}

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream !== 'function') {
    throw new Error('DecompressionStream is unavailable in this runtime for deflated ZIP entries.');
  }

  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  const copy = new Uint8Array(compressed.byteLength);
  copy.set(compressed);
  const writeDone = writer.write(copy).then(() => writer.close());

  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }

  await writeDone;
  const out = new Uint8Array(total);
  let offset = 0;

  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return out;
}

function findEocdOffset(bytes: Uint8Array, view: DataView): number {
  const minOffset = Math.max(0, bytes.byteLength - 65_557);
  for (let i = bytes.byteLength - 22; i >= minOffset; i -= 1) {
    if (view.getUint32(i, true) === SIG_EOCD) return i;
  }
  throw new Error('Invalid ZIP archive: End of Central Directory (EOCD) not found.');
}

export async function parseZipArchive(input: Uint8Array | ArrayBuffer): Promise<ZipArchive> {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.byteLength < 22) throw new Error('Invalid ZIP archive: buffer too small.');

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocdOffset = findEocdOffset(bytes, view);
  const entryCount = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8');

  const entries: ZipEntry[] = [];
  const byName = new Map<string, ZipEntry>();
  let pos = cdOffset;

  for (let i = 0; i < entryCount; i += 1) {
    if (pos + 46 > bytes.byteLength || view.getUint32(pos, true) !== SIG_CENTRAL) {
      throw new Error(`Invalid ZIP central directory header at entry ${i}.`);
    }

    const method = view.getUint16(pos + 10, true);
    const compressedSize = view.getUint32(pos + 20, true);
    const uncompressedSize = view.getUint32(pos + 24, true);
    const nameLen = view.getUint16(pos + 28, true);

    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localOffset = view.getUint32(pos + 42, true);
    const rawName = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    pos += 46 + nameLen + extraLen + commentLen;

    if (rawName.endsWith('/')) continue;
    const name = sanitizeZipPath(rawName);
    if (localOffset + 30 > bytes.byteLength || view.getUint32(localOffset, true) !== SIG_LOCAL) {
      throw new Error(`Invalid ZIP local file header for "${name}".`);
    }

    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > bytes.byteLength) throw new Error(`ZIP entry "${name}" exceeds archive bounds.`);
    const rawSlice = bytes.subarray(dataStart, dataEnd);

    const readBytes = async (): Promise<Uint8Array> => {
      if (method === 0) return rawSlice.slice();
      if (method === 8) return inflateRaw(rawSlice);
      throw new Error(`Unsupported ZIP compression method ${method} for "${name}".`);
    };

    const entry: ZipEntry = Object.freeze({
      name,
      method,
      compressedSize,
      uncompressedSize,
      readBytes,
      readText: async () => decoder.decode(await readBytes()),
    });

    entries.push(entry);
    byName.set(name, entry);
  }

  return Object.freeze({ entries: Object.freeze(entries), get: (n: string) => byName.get(n) });
}
