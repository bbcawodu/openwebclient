import {
  decodeCbzArchive,
  type DecodeBookArchiveOptions,
  type DecodedBookPage,
  type DecodedBookResult,
} from './cbzDecoder.ts';
import { parseZipArchive } from './zipReader.ts';

function toUint8(input: Uint8Array | ArrayBuffer): Uint8Array {
  return input instanceof Uint8Array ? input : new Uint8Array(input);
}

function stripXhtmlToText(html: string): { title?: string; text: string } {
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>|<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  const rawTitle = (titleMatch?.[1] || titleMatch?.[2] || '').replace(/<[^>]+>/g, '').trim();
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return { ...(rawTitle ? { title: rawTitle } : {}), text: body };
}

function resolveRelativePath(baseDir: string, href: string): string {
  const cleanHref = href.split('#')[0]?.split('?')[0] ?? href;
  if (!baseDir) return cleanHref.replace(/^\/+/, '');
  return `${baseDir}/${cleanHref}`.replace(/\/+/g, '/');
}

/** Decodes a binary `.epub` archive via `META-INF/container.xml` + OPF spine (or optional DI `epubjsAdapter`). */
export async function decodeEpubArchive(
  input: Uint8Array | ArrayBuffer,
  options: Pick<DecodeBookArchiveOptions, 'title' | 'epubjsAdapter'> = {},
): Promise<DecodedBookResult> {
  const bytes = toUint8(input);
  if (options.epubjsAdapter) {
    return Object.freeze({ state: await options.epubjsAdapter.decode(bytes, options.title), revoke() {} });
  }

  const archive = await parseZipArchive(bytes);
  const containerXml = await archive.get('META-INF/container.xml')?.readText();
  if (!containerXml) throw new Error('Invalid EPUB archive: missing META-INF/container.xml.');

  const opfPath = /full-path="([^"]+)"/i.exec(containerXml)?.[1];
  if (!opfPath) throw new Error('Invalid EPUB archive: missing OPF rootfile path.');

  const opfXml = await archive.get(opfPath)?.readText();
  if (!opfXml) throw new Error(`Invalid EPUB archive: missing OPF manifest "${opfPath}".`);

  const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';
  const dcTitle = /<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i.exec(opfXml)?.[1]?.trim();
  const manifest = new Map<string, string>();
  for (const match of opfXml.matchAll(/<item\b([^>]+)\/?>/gi)) {
    const attrs = match[1] ?? '';
    const id = /\bid="([^"]+)"/i.exec(attrs)?.[1];
    const href = /\bhref="([^"]+)"/i.exec(attrs)?.[1];
    if (id && href) manifest.set(id, resolveRelativePath(opfDir, href));
  }

  const pages: DecodedBookPage[] = [];
  for (const match of opfXml.matchAll(/<itemref\b[^>]*idref="([^"]+)"/gi)) {
    const href = manifest.get(match[1] ?? '');
    const chapterEntry = href ? archive.get(href) : undefined;
    if (!chapterEntry) continue;
    const parsed = stripXhtmlToText(await chapterEntry.readText());
    pages.push({
      index: pages.length,
      text: parsed.text || 'Empty chapter.',
      ...(parsed.title ? { chapterTitle: parsed.title } : {}),
    });
  }

  return Object.freeze({
    state: Object.freeze({ title: options.title || dcTitle || 'EPUB Book', format: 'epub', pages: Object.freeze(pages), currentPage: 0 }),
    revoke() {},
  });
}

/** Decodes a binary `.pdf` document cleanly (or delegates to an optional DI `pdfjsAdapter`). */
export async function decodePdfDocument(
  input: Uint8Array | ArrayBuffer,
  options: Pick<DecodeBookArchiveOptions, 'title' | 'pdfjsAdapter'> = {},
): Promise<DecodedBookResult> {
  const bytes = toUint8(input);
  if (options.pdfjsAdapter) {
    return Object.freeze({ state: await options.pdfjsAdapter.decode(bytes, options.title), revoke() {} });
  }
  const latin1 = new TextDecoder('latin1').decode(bytes);
  if (!latin1.startsWith('%PDF-')) throw new Error('Invalid PDF document: missing %PDF- magic header.');

  const textBlocks: string[] = [];
  for (const bt of latin1.matchAll(/BT([\s\S]*?)ET/g)) {
    const inner = bt[1] ?? '';
    const runs = [...inner.matchAll(/\(([^()]*)\)\s*Tj/g)].map((m) => m[1] ?? '');
    if (runs.length > 0) textBlocks.push(runs.join(' ').trim());
  }

  const pageMatches = latin1.match(/\/Type\s*\/Page\b/g);
  const pageCount = Math.max(1, textBlocks.length, pageMatches?.length ?? 0);

  const pages: DecodedBookPage[] = Array.from({ length: pageCount }, (_, i) => ({
    index: i,
    chapterTitle: `Page ${i + 1}`,
    text: textBlocks[i] || `PDF Page ${i + 1} (inject pdfjsAdapter for full canvas vector rendering).`,
  }));

  return Object.freeze({
    state: Object.freeze({ title: options.title || 'PDF Document', format: 'pdf', pages: Object.freeze(pages), currentPage: 0 }),
    revoke() {},
  });
}

/** Unified binary book/comic archive decoder with magic-byte sniffing (`%PDF-`, EPUB ZIP, CBZ ZIP). */
export async function decodeBookArchive(
  input: Uint8Array | ArrayBuffer,
  options: DecodeBookArchiveOptions = {},
): Promise<DecodedBookResult> {
  const bytes = toUint8(input);
  if (options.format === 'pdf' || (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46)) {
    return decodePdfDocument(bytes, options);
  }
  if (options.format === 'epub') return decodeEpubArchive(bytes, options);
  if (options.format === 'cbz') return decodeCbzArchive(bytes, options);
  const zip = await parseZipArchive(bytes);
  return zip.get('META-INF/container.xml') ? decodeEpubArchive(bytes, options) : decodeCbzArchive(bytes, options);
}
