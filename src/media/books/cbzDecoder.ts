import { parseZipArchive } from './zipReader.ts';

/** Single rendered page extracted from an EPUB, PDF, or CBZ book archive. */
export interface DecodedBookPage {
  readonly index: number;
  readonly text?: string;
  readonly imageUrl?: string;
  readonly chapterTitle?: string;
}

/** Immutable reader state containing decoded pages, title, format, and active page index. */
export interface DecodedBookState {
  readonly title: string;
  readonly format: 'epub' | 'pdf' | 'cbz';
  readonly pages: ReadonlyArray<DecodedBookPage>;
  readonly currentPage: number;
}

/** Decoded book payload paired with a cleanup callback that revokes allocated ObjectURLs. */
export interface DecodedBookResult {
  readonly state: DecodedBookState;
  revoke(): void;
}

/** Minimal URL object-URL lifecycle interface for creating and revoking page blobs. */
export interface BookUrlApiLike {
  createObjectURL(blob: Blob): string;
  revokeObjectURL(url: string): void;
}

/** Optional pluggable decoder adapter (e.g. epub.js or pdf.js) overriding built-in parsing. */
export interface ExternalBookDecoderAdapter {
  decode(bytes: Uint8Array, title?: string): Promise<DecodedBookState>;
}

/** Configuration options controlling book format override, title, and injected decoders. */
export interface DecodeBookArchiveOptions {
  readonly format?: 'epub' | 'pdf' | 'cbz';
  readonly title?: string;
  readonly urlApi?: BookUrlApiLike;
  readonly epubjsAdapter?: ExternalBookDecoderAdapter;
  readonly pdfjsAdapter?: ExternalBookDecoderAdapter;
}

const IMAGE_MIME: Readonly<Record<string, string>> = Object.freeze({
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
});

function getImageMime(name: string): string | null {
  const lower = name.toLowerCase();
  for (const [ext, mime] of Object.entries(IMAGE_MIME)) {
    if (lower.endsWith(ext)) return mime;
  }
  return null;
}

/** Decodes a binary `.cbz` comic archive into naturally-sorted image pages with leak-free ObjectURL revocation. */
export async function decodeCbzArchive(
  input: Uint8Array | ArrayBuffer,
  options: Pick<DecodeBookArchiveOptions, 'title' | 'urlApi'> = {},
): Promise<DecodedBookResult> {
  const archive = await parseZipArchive(input);
  const imageEntries = archive.entries
    .filter((e) => !e.name.startsWith('__MACOSX/') && getImageMime(e.name) !== null)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

  const urlApi = options.urlApi ?? (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL : undefined);
  const createdUrls: string[] = [];
  const pages: DecodedBookPage[] = [];

  for (let i = 0; i < imageEntries.length; i += 1) {
    const entry = imageEntries[i]!;
    const mime = getImageMime(entry.name) ?? 'image/jpeg';
    const raw = await entry.readBytes();

    let imageUrl: string;
    if (urlApi && typeof Blob !== 'undefined') {
      const copy = new Uint8Array(raw.byteLength);
      copy.set(raw);
      imageUrl = urlApi.createObjectURL(new Blob([copy], { type: mime }));
      createdUrls.push(imageUrl);
    } else {
      const b64 = typeof Buffer !== 'undefined' ? Buffer.from(raw).toString('base64') : '';
      imageUrl = `data:${mime};base64,${b64}`;
    }

    pages.push({ index: i, imageUrl, chapterTitle: entry.name });
  }

  return Object.freeze({
    state: Object.freeze({ title: options.title || 'Comic Archive', format: 'cbz', pages: Object.freeze(pages), currentPage: 0 }),
    revoke() {
      for (const u of createdUrls) urlApi?.revokeObjectURL(u);
      createdUrls.length = 0;
    },
  });
}
