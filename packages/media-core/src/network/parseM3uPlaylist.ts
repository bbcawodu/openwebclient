/** Parsed IPTV channel entry extracted from an `#EXTM3U` / `#EXTINF` playlist. */
export interface M3uChannelEntry {
  id: string;
  title: string;
  streamUrl: string;
  group?: string;
  logoUrl?: string;
}

const ATTR_RE = /([a-zA-Z0-9_-]+)="([^"]*)"/g;
const SAFE_HTTP_RE = /^https?:\/\//i;

function parseExtinfAttributes(headerLine: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  ATTR_RE.lastIndex = 0;

  let match = ATTR_RE.exec(headerLine);
  while (match) {
    const key = match[1]?.toLowerCase();
    if (key) attrs[key] = match[2] ?? '';
    match = ATTR_RE.exec(headerLine);
  }

  return attrs;
}

/**
 * Parses an `#EXTM3U` / `#EXTINF` IPTV playlist into normalized channel entries.
 * Filters out unsafe schemes and caps results to keep UI rendering fast on large lists.
 */
export function parseM3uPlaylist(
  rawText: string,
  { maxChannels = 60, httpsOnly = false }: { maxChannels?: number; httpsOnly?: boolean } = {},
): M3uChannelEntry[] {
  if (typeof rawText !== 'string' || !rawText.trim()) return [];

  const lines = rawText.split(/\r?\n/);
  const channels: M3uChannelEntry[] = [];
  let pendingTitle = '';
  let pendingAttrs: Record<string, string> = {};

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      pendingAttrs = parseExtinfAttributes(line);
      const commaIdx = line.indexOf(',');
      pendingTitle = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : '';
      continue;
    }

    if (line.startsWith('#')) continue;
    if (!SAFE_HTTP_RE.test(line)) {
      pendingTitle = '';
      pendingAttrs = {};
      continue;
    }
    if (httpsOnly && !/^https:\/\//i.test(line)) {
      pendingTitle = '';
      pendingAttrs = {};
      continue;
    }

    const idx = channels.length + 1;
    const title = pendingTitle || pendingAttrs['tvg-name'] || `IPTV Channel ${idx}`;
    channels.push({
      id: pendingAttrs['tvg-id'] || `iptv-${idx}`,
      title,
      streamUrl: line,
      group: pendingAttrs['group-title'] || undefined,
      logoUrl: pendingAttrs['tvg-logo'] || undefined,
    });

    pendingTitle = '';
    pendingAttrs = {};
    if (channels.length >= maxChannels) break;
  }

  return channels;
}
