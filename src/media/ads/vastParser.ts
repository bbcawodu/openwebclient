import type { AdCreative, AdPod } from '../adBreakManager.ts';

export interface VastMediaFile {
  url: string;
  type: string;
  bitrate?: number;
  width?: number;
  height?: number;
}

export interface VastParsedAd extends AdCreative {
  title: string;
  impressions: string[];
  trackingEvents: Record<string, string[]>;
  mediaFiles: VastMediaFile[];
  clickThroughUrl: string | null;
}

export interface ParsedVastResponse {
  version: string;
  ads: VastParsedAd[];
  toAdPod(podId?: string): AdPod;
}

function unwrapCdata(raw: string): string {
  return raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
}

export function parseVastTimecodeSec(raw: string | null | undefined, durationSec = 0): number | null {
  if (!raw) return null;
  const s = raw.trim();
  if (s.endsWith('%')) {
    const pct = Number(s.slice(0, -1));
    return Number.isFinite(pct) && durationSec > 0 ? Math.round((pct / 100) * durationSec) : null;
  }
  const parts = s.split(':').map((p) => Number(p));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0);
  }
  return null;
}

function extractTagValues(xml: string, tagName: string): string[] {
  const re = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'gi');
  const results: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    const val = unwrapCdata(m[1] ?? '');
    if (val) results.push(val);
  }
  return results;
}

function parseAttr(attrBlock: string, name: string): string | null {
  const m = new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(attrBlock);
  return m?.[1] ?? null;
}

/**
 * Clean-room VAST 3.0/4.x linear XML parser extracting durations, skipoffset,
 * media files, impression URLs, and quartile/skip tracking beacons.
 */
export function parseVastXml(xml: string): ParsedVastResponse {
  const source = String(xml || '');
  const versionMatch = /<VAST\b[^>]*\bversion\s*=\s*["']([^"']+)["']/i.exec(source);
  const version = versionMatch?.[1] ?? '4.0';

  const adBlocks: Array<{ attrs: string; body: string }> = [];
  const adRe = /<Ad\b([^>]*)>([\s\S]*?)<\/Ad>/gi;
  let m: RegExpExecArray | null;
  while ((m = adRe.exec(source)) !== null) {
    adBlocks.push({ attrs: m[1] ?? '', body: m[2] ?? '' });
  }

  const ads: VastParsedAd[] = [];
  for (let i = 0; i < adBlocks.length; i += 1) {
    const block = adBlocks[i]!;
    const id = parseAttr(block.attrs, 'id') || `vast-ad-${i + 1}`;
    const title = extractTagValues(block.body, 'AdTitle')[0] ?? `Ad ${i + 1}`;
    const impressions = extractTagValues(block.body, 'Impression');
    const clickThroughUrl = extractTagValues(block.body, 'ClickThrough')[0] ?? null;

    const linearMatch = /<Linear\b([^>]*)>([\s\S]*?)<\/Linear>/i.exec(block.body);
    if (!linearMatch) continue;
    const linearAttrs = linearMatch[1] ?? '';
    const linearBody = linearMatch[2] ?? '';

    const durationRaw = extractTagValues(linearBody, 'Duration')[0];
    const durationSec = parseVastTimecodeSec(durationRaw) ?? 15;
    const skipOffsetRaw = parseAttr(linearAttrs, 'skipoffset');
    const skippableAfterSec = parseVastTimecodeSec(skipOffsetRaw, durationSec);

    const trackingEvents: Record<string, string[]> = {};
    const trackRe = /<Tracking\b([^>]*)>([\s\S]*?)<\/Tracking>/gi;
    let tm: RegExpExecArray | null;
    while ((tm = trackRe.exec(linearBody)) !== null) {
      const evName = parseAttr(tm[1] ?? '', 'event');
      const url = unwrapCdata(tm[2] ?? '');
      if (evName && url) {
        (trackingEvents[evName] ??= []).push(url);
      }
    }

    const mediaFiles: VastMediaFile[] = [];
    const mfRe = /<MediaFile\b([^>]*)>([\s\S]*?)<\/MediaFile>/gi;
    let mm: RegExpExecArray | null;
    while ((mm = mfRe.exec(linearBody)) !== null) {
      const attrs = mm[1] ?? '';
      const url = unwrapCdata(mm[2] ?? '');
      if (!url) continue;
      const bitrate = Number(parseAttr(attrs, 'bitrate'));
      const width = Number(parseAttr(attrs, 'width'));
      const height = Number(parseAttr(attrs, 'height'));
      mediaFiles.push({
        url,
        type: parseAttr(attrs, 'type') || 'video/mp4',
        ...(Number.isFinite(bitrate) && bitrate > 0 ? { bitrate } : {}),
        ...(Number.isFinite(width) && width > 0 ? { width } : {}),
        ...(Number.isFinite(height) && height > 0 ? { height } : {}),
      });
    }

    ads.push({
      id,
      title,
      durationSec,
      skippableAfterSec,
      impressions,
      trackingEvents,
      mediaFiles,
      clickThroughUrl,
    });
  }

  return Object.freeze({
    version,
    ads,
    toAdPod(podId = 'vast-pod-1'): AdPod {
      return {
        id: podId,
        ads: ads.map((a) => ({
          id: a.id,
          durationSec: a.durationSec,
          skippableAfterSec: a.skippableAfterSec,
        })),
      };
    },
  });
}
