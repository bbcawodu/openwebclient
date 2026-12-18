import type { CmsdServerHints, ContentSteeringDirective } from './types.ts';

/** Parses HLS `#EXT-X-CONTENT-STEERING` or DASH `<ContentSteering>` tags from a manifest string. */
export function parseContentSteeringManifest(manifestText: string): ContentSteeringDirective | null {
  const raw = String(manifestText || '');
  if (!raw) return null;

  const hlsMatch = /#EXT-X-CONTENT-STEERING:([^\r\n]+)/i.exec(raw);
  if (hlsMatch?.[1]) {
    const attrs = hlsMatch[1];
    const uri = /SERVER-URI="([^"]+)"/i.exec(attrs)?.[1]?.trim() || '';
    const pathway = /PATHWAY-ID="([^"]+)"/i.exec(attrs)?.[1]?.trim() || null;
    if (!uri) return null;

    return Object.freeze({ serverUri: uri, defaultPathwayId: pathway, queryBeforeStart: false });
  }

  const dashMatch = /<ContentSteering\b([^>]*)>([^<]*)<\/ContentSteering>/i.exec(raw);
  if (dashMatch) {
    const attrs = dashMatch[1] ?? '';
    const uri = (dashMatch[2] ?? '').trim();
    const pathway = /defaultServiceLocation="([^"]+)"/i.exec(attrs)?.[1]?.trim() || null;
    const queryBeforeStart = /queryBeforeStart="true"/i.test(attrs);
    if (!uri) return null;

    return Object.freeze({ serverUri: uri, defaultPathwayId: pathway, queryBeforeStart });
  }

  return null;
}

function parseDictionaryTokens(header: string): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const part of header.split(',')) {
    for (const seg of part.split(';')) {
      const trimmed = seg.trim();
      if (!trimmed) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) tokens.set(trimmed, 'true');
      else tokens.set(trimmed.slice(0, eq).trim(), trimmed.slice(eq + 1).trim().replace(/^"|"$/g, ''));
    }
  }

  return tokens;
}

function toFiniteNumber(val: string | undefined): number | undefined {
  if (val === undefined) return undefined;
  const n = Number(val);
  return Number.isFinite(n) ? n : undefined;
}

/** Parses CTA-5006 `CMSD-Static` and `CMSD-Dynamic` HTTP response headers into structured ABR/CDN hints. */
export function parseCmsdHeaders(headers: {
  cmsdStatic?: string | null;
  cmsdDynamic?: string | null;
}): CmsdServerHints {
  const combined = [headers.cmsdStatic, headers.cmsdDynamic].filter(Boolean).join(',');
  if (!combined) return Object.freeze({});

  const tokens = parseDictionaryTokens(combined);
  const encodedBitrateKbps = toFiniteNumber(tokens.get('br'));
  const estimatedThroughputKbps = toFiniteNumber(tokens.get('etp'));
  const maxSuggestedBitrateKbps = toFiniteNumber(tokens.get('mb'));

  const responseDelayMs = toFiniteNumber(tokens.get('rd'));
  const rttMs = toFiniteNumber(tokens.get('rtt'));
  const cacheHit = tokens.has('n') ? false : tokens.has('etp') || tokens.has('rd') ? true : undefined;

  return Object.freeze({
    ...(encodedBitrateKbps !== undefined ? { encodedBitrateKbps } : {}),
    ...(estimatedThroughputKbps !== undefined ? { estimatedThroughputKbps } : {}),
    ...(maxSuggestedBitrateKbps !== undefined ? { maxSuggestedBitrateKbps } : {}),
    ...(responseDelayMs !== undefined ? { responseDelayMs } : {}),
    ...(rttMs !== undefined ? { rttMs } : {}),
    ...(cacheHit !== undefined ? { cacheHit } : {}),
  });
}

/** Computes a bounded `[0, 100+]` CDN pathway health score from rolling error, latency, throughput, and stall stats. */
export function computeCdnPathwayScore(
  state: { requests: number; errors: number; avgTtfbMs: number; ewmaThroughputKbps: number; stallCount: number; priorityRank: number; penalizedUntilMs: number },
  nowMs: number,
): number {
  const errRate = state.requests > 0 ? state.errors / state.requests : 0;
  const penalty = nowMs < state.penalizedUntilMs ? 60 : 0;
  const latencyPenalty = Math.min(30, state.avgTtfbMs / 40);
  const throughputBonus = Math.min(20, state.ewmaThroughputKbps / 1500);
  const stallPenalty = Math.min(30, state.stallCount * 10);
  const priorityBonus = Math.max(0, 10 - state.priorityRank * 2);

  return Math.max(0, Number((100 - errRate * 100 - latencyPenalty - stallPenalty - penalty + throughputBonus + priorityBonus).toFixed(2)));
}
