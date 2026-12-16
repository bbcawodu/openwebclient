import type { RawMediaItemInput } from './contract.ts';

/** Verified open-source & public-domain CORS-enabled DASH/HLS/MP4 demo streams across anime, boxing, combat, sci-fi & documentary genres. */
export const OPEN_REFERENCE_STREAM_CATALOG = Object.freeze({
  sintel: {
    url: 'https://storage.googleapis.com/shaka-demo-assets/sintel/dash.mpd',
    format: 'dash' as const,
  },
  superman1941: {
    url: 'https://archive.org/download/superman_1941/superman_1941_512kb.mp4',
    format: 'direct' as const,
  },
  tearsOfSteel: {
    url: 'https://storage.googleapis.com/shaka-demo-assets/tos-ttml/dash.mpd',
    format: 'dash' as const,
  },
  joeLouis: {
    url: 'https://archive.org/download/TheJoeLouisStory/TheJoeLouisStory.mp4',
    format: 'direct' as const,
  },
  boxingSparring: {
    url: 'https://archive.org/download/boxingsparring/Allcomp.ia.mp4',
    format: 'direct' as const,
  },
  combatWrestling: {
    url: 'https://archive.org/download/whs-wrestling-vs-newton-north-february-3-2022/1506-1%20WHSWrestling02032022.mp4',
    format: 'direct' as const,
  },
  angelOne: {
    url: 'https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd',
    format: 'dash' as const,
  },
  heliocentrism: {
    url: 'https://storage.googleapis.com/shaka-demo-assets/heliocentrism/heliocentrism.mpd',
    format: 'dash' as const,
  },
  bigBuckBunnyHls: {
    url: 'https://storage.googleapis.com/shaka-demo-assets/bbb-dark-truths-hls/hls.m3u8',
    format: 'hls' as const,
  },
  elephantsDream: {
    url: 'https://archive.org/download/ElephantsDream/ed_1024_512kb.mp4',
    format: 'direct' as const,
  },
} as const);

/** Legacy shorthand exposing primary DASH and HLS reference stream URLs. */
export const OPEN_REFERENCE_STREAMS = Object.freeze({
  dash: OPEN_REFERENCE_STREAM_CATALOG.sintel.url,
  hls: OPEN_REFERENCE_STREAM_CATALOG.bigBuckBunnyHls.url,
} as const);

/** Live TV Electronic Program Guide slot bound to a channel with ISO-8601 start/end timestamps. */
export interface EpgProgram {
  id: string;
  channelId: string;
  title: string;
  startIso: string;
  endIso: string;
}

/** Live linear channels mapped to distinct verified open streams across boxing, anime, combat, and science. */
export const DEFAULT_LIVE_CHANNELS: ReadonlyArray<RawMediaItemInput> = Object.freeze([
  {
    id: 'ch-101',
    number: '101',
    title: 'Classic Boxing Ring 24/7',
    kind: 'LIVE',
    isLive: true,
    rating: 'PG',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.joeLouis.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.joeLouis.format,
  },
  {
    id: 'ch-102',
    number: '102',
    title: 'Open Anime & Animation Live',
    kind: 'LIVE',
    isLive: true,
    rating: 'PG',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.sintel.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.sintel.format,
  },
  {
    id: 'ch-103',
    number: '103',
    title: 'Combat & Grappling Arena TV',
    kind: 'LIVE',
    isLive: true,
    rating: 'PG',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.combatWrestling.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.combatWrestling.format,
  },
  {
    id: 'ch-104',
    number: '104',
    title: 'Open Observatory Sci-Fi Broadcast',
    kind: 'LIVE',
    isLive: true,
    rating: 'NR',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.angelOne.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.angelOne.format,
  },
]);

/** Sample Electronic Program Guide entries across all 4 live broadcast channels. */
export const DEFAULT_EPG: ReadonlyArray<EpgProgram> = Object.freeze([
  { id: 'prog-1', channelId: 'ch-101', title: 'Joe Louis Heavyweight Retrospective', startIso: '2026-12-16T18:00:00Z', endIso: '2026-12-16T19:30:00Z' },
  { id: 'prog-2', channelId: 'ch-101', title: 'Ringside Sparring Breakdown', startIso: '2026-12-16T19:30:00Z', endIso: '2026-12-16T20:30:00Z' },
  { id: 'prog-3', channelId: 'ch-102', title: 'Sintel & Fleischer Action Double Feature', startIso: '2026-12-16T18:00:00Z', endIso: '2026-12-16T19:30:00Z' },
  { id: 'prog-4', channelId: 'ch-103', title: 'Championship Grappling Dual Meet', startIso: '2026-12-16T18:00:00Z', endIso: '2026-12-16T20:00:00Z' },
  { id: 'prog-5', channelId: 'ch-104', title: 'Orbital Weather & Sci-Fi Dispatch', startIso: '2026-12-16T18:00:00Z', endIso: '2026-12-16T19:00:00Z' },
]);

export function buildSampleWebVtt(itemTitle: string, protocolLabel: string): string {
  return `WEBVTT

00:00:00.500 --> 00:00:05.000
OpenClient Media — Adaptive Player (${protocolLabel})

00:00:05.500 --> 00:00:12.000
Now playing: ${itemTitle}

00:00:12.500 --> 00:00:22.000
Live WebVTT captions synced directly to HTML5 video timeupdate.`;
}
