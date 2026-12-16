import { parseVastTimecodeSec, parseVastXml, type ParsedVastResponse } from './vastParser.ts';

export type VmapBreakPosition = 'pre-roll' | 'mid-roll' | 'post-roll';

/** Parsed VMAP `<AdBreak>` slot with resolved roll position, offset in seconds, and ad source. */
export interface VmapAdBreak {
  readonly breakId: string;
  readonly breakType: string;
  readonly timeOffset: string;
  readonly position: VmapBreakPosition;
  readonly offsetSec: number | null;
  readonly adTagUri: string | null;
  readonly inlineVast: ParsedVastResponse | null;
}

/** Normalized VMAP 1.0 ad break schedule ordered from pre-roll through post-roll. */
export interface ParsedVmapSchedule {
  readonly version: string;
  readonly breaks: ReadonlyArray<VmapAdBreak>;
}

function readAttr(tag: string, name: string): string {
  const m = tag.match(new RegExp(`${name}="([^"]*)"`, 'i'));
  return m?.[1]?.trim() ?? '';
}

function resolveOffset(timeOffset: string): { position: VmapBreakPosition; offsetSec: number | null } {
  const lower = timeOffset.toLowerCase();
  if (!lower || lower === 'start' || lower === '00:00:00') {
    return { position: 'pre-roll', offsetSec: 0 };
  }
  if (lower === 'end') return { position: 'post-roll', offsetSec: null };
  if (lower.endsWith('%')) {
    const pct = Number.parseFloat(lower.slice(0, -1));
    return { position: pct <= 0 ? 'pre-roll' : pct >= 100 ? 'post-roll' : 'mid-roll', offsetSec: null };
  }
  const sec = parseVastTimecodeSec(timeOffset) ?? 0;
  return { position: sec > 0 ? 'mid-roll' : 'pre-roll', offsetSec: Number.isFinite(sec) ? sec : 0 };
}

function extractTagText(xml: string, tagName: string): string | null {
  const m = xml.match(new RegExp(`<(?:[a-z0-9_-]+:)?${tagName}[^>]*>([\\s\\S]*?)<\\/(?:[a-z0-9_-]+:)?${tagName}>`, 'i'));
  if (!m?.[1]) return null;
  const cleaned = m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
  return cleaned || null;
}

/**
 * Clean-room IAB VMAP 1.0 multi-break XML parser supporting pre-roll, mid-roll,
 * and post-roll `<AdBreak>` entries with `<AdTagURI>` or inline `<VASTAdData>`.
 */
export function parseVmapXml(xml: string): ParsedVmapSchedule {
  const versionMatch = xml.match(/<(?:[a-z0-9_-]+:)?VMAP[^>]*version="([^"]+)"/i);
  const version = versionMatch?.[1] ?? '1.0';
  const breaks: VmapAdBreak[] = [];
  const breakRe = /<(?:[a-z0-9_-]+:)?AdBreak([^>]*)>([\s\S]*?)<\/(?:[a-z0-9_-]+:)?AdBreak>/gi;
  let match: RegExpExecArray | null = breakRe.exec(xml);
  let idx = 0;

  while (match !== null) {
    const attrs = match[1] ?? '';
    const body = match[2] ?? '';
    const breakId = readAttr(attrs, 'breakId') || `break-${idx + 1}`;
    const breakType = readAttr(attrs, 'breakType') || 'linear';
    const timeOffset = readAttr(attrs, 'timeOffset') || 'start';

    const { position, offsetSec } = resolveOffset(timeOffset);
    const adTagUri = extractTagText(body, 'AdTagURI');
    const vastDataMatch = body.match(/<(?:[a-z0-9_-]+:)?VAST[\s\S]*?<\/(?:[a-z0-9_-]+:)?VAST>/i);
    const inlineVast = vastDataMatch?.[0] ? parseVastXml(vastDataMatch[0]) : null;

    breaks.push(Object.freeze({
      breakId,
      breakType,
      timeOffset,
      position,
      offsetSec,
      adTagUri,
      inlineVast,
    }));

    idx += 1;
    match = breakRe.exec(xml);
  }

  breaks.sort((a, b) => {
    const order = { 'pre-roll': 0, 'mid-roll': 1, 'post-roll': 2 };
    if (order[a.position] !== order[b.position]) return order[a.position] - order[b.position];
    return (a.offsetSec ?? Number.MAX_SAFE_INTEGER) - (b.offsetSec ?? Number.MAX_SAFE_INTEGER);
  });

  return Object.freeze({ version, breaks: Object.freeze(breaks) });
}
