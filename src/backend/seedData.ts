import type { RawMediaItemInput } from './contract.ts';

/** Public unbranded DASH and HLS reference stream URLs used by in-memory and demo adapters. */
export const OPEN_REFERENCE_STREAMS = Object.freeze({
  dash: 'https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd',
  hls: 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8',
} as const);

/** Live TV Electronic Program Guide slot bound to a channel with ISO-8601 start/end timestamps. */
export interface EpgProgram {
  id: string;
  channelId: string;
  title: string;
  startIso: string;
  endIso: string;
}

export const DEFAULT_SEED_ITEMS: ReadonlyArray<RawMediaItemInput> = Object.freeze([
  {
    id: 'feature-001',
    title: 'Atmospheric Physics: Field Recordings',
    kind: 'MOVIE',
    libraryId: 'lib-movies',
    rating: 'PG',
    year: 2026,
    genres: ['Documentary', 'Science'],
    durationSec: 3420,
    resumeSec: 420,
    synopsis: 'Reference documentary stream demonstrating DirectPlay, adaptive ABR, skip segments, and trickplay cues.',
    skipSegments: [
      { label: 'Intro', startSec: 20, endSec: 75 },
      { label: 'Credits', startSec: 3320, endSec: 3420 },
    ],
    communityRating: 4.8,
  },
  {
    id: 'series-002',
    title: 'Systems Architecture Foundations',
    kind: 'SERIES',
    libraryId: 'lib-shows',
    rating: 'G',
    year: 2026,
    genres: ['Education', 'Engineering'],
    durationSec: 2700,
    synopsis: 'Modular multi-season lecture series covering dependency inversion, edge caching, and media delivery.',
    seasons: [{ id: 's-201', title: 'Season 1', seasonNumber: 1 }],
    episodes: [
      { id: 'ep-201', seasonId: 's-201', title: 'S1E1: Dependency Inversion', durationSec: 1350, durationLabel: '22m' },
      { id: 'ep-202', seasonId: 's-201', title: 'S1E2: Edge Cache Discipline', durationSec: 1350, durationLabel: '23m' },
    ],
    communityRating: 4.9,
  },
  {
    id: 'music-003',
    title: 'Ambient Telemetry Suite',
    kind: 'AUDIO',
    libraryId: 'lib-music',
    artist: 'OpenClient Ensemble',
    album: 'Reference Acoustics Vol. 1',
    rating: 'G',
    year: 2026,
    genres: ['Ambient', 'Instrumental'],
    durationSec: 264,
    synopsis: 'Lossless audio track for testing persistent audio queue and mini-player controls.',
  },
  {
    id: 'doc-004',
    title: 'Marine Acoustics Archive',
    kind: 'MOVIE',
    libraryId: 'lib-movies',
    rating: 'G',
    year: 2025,
    genres: ['Documentary', 'Nature'],
    durationSec: 3100,
    synopsis: 'Deep-ocean acoustic field survey.',
    communityRating: 4.6,
  },
  {
    id: 'doc-005',
    title: 'Precision Optics & Microscopy',
    kind: 'MOVIE',
    libraryId: 'lib-movies',
    rating: 'PG',
    year: 2026,
    genres: ['Science'],
    durationSec: 2880,
    synopsis: 'High-contrast imaging study.',
    communityRating: 4.7,
  },
]);

export const DEFAULT_LIVE_CHANNELS: ReadonlyArray<RawMediaItemInput> = Object.freeze([
  { id: 'ch-101', number: '101', title: 'Open Observatory Live', kind: 'LIVE', isLive: true, rating: 'NR' },
  { id: 'ch-102', number: '102', title: 'Public Science Broadcast', kind: 'LIVE', isLive: true, rating: 'G' },
]);

export const DEFAULT_EPG: ReadonlyArray<EpgProgram> = Object.freeze([
  { id: 'prog-1', channelId: 'ch-101', title: 'Orbital Weather Briefing', startIso: '2026-12-14T18:00:00Z', endIso: '2026-12-14T19:00:00Z' },
  { id: 'prog-2', channelId: 'ch-101', title: 'Deep Space Telemetry Feed', startIso: '2026-12-14T19:00:00Z', endIso: '2026-12-14T20:00:00Z' },
  { id: 'prog-3', channelId: 'ch-102', title: 'Optics Lab Live Demo', startIso: '2026-12-14T18:00:00Z', endIso: '2026-12-14T19:30:00Z' },
]);

export function buildSampleWebVtt(itemTitle: string, protocolLabel: string): string {
  return `WEBVTT

00:00:00.500 --> 00:00:05.000
OpenClient Media — Adaptive Shaka Player (${protocolLabel})

00:00:05.500 --> 00:00:12.000
Now playing: ${itemTitle}

00:00:12.500 --> 00:00:22.000
Live WebVTT captions synced directly to HTML5 video timeupdate.`;
}
