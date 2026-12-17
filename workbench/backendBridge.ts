import {
  buildCinemaArtworkDataUri,
  createInMemoryBackendAdapter,
  DEFAULT_LIVE_CHANNELS,
  OPEN_REFERENCE_STREAM_CATALOG,
  type ProfileRecord,
} from '../src/index.ts';
import { SAMPLE_ITEMS, type WorkbenchSampleItem } from './sampleItems.ts';

/** Resolved catalog, profile, and metadata snapshot loaded from the active workbench DI backend. */
export interface WorkbenchBackendSnapshot {
  readonly flavor: 'jellyfin' | 'ott';
  readonly backendId: string;
  readonly label: string;
  readonly items: ReadonlyArray<WorkbenchSampleItem>;
  readonly profiles: ReadonlyArray<ProfileRecord>;
  readonly capabilitiesSummary: string;
}

const LIVE_WORKBENCH_ITEMS: ReadonlyArray<WorkbenchSampleItem> = Object.freeze(
  DEFAULT_LIVE_CHANNELS.map((ch, idx) => ({
    id: String(ch.id ?? `live-${idx}`),
    title: String(ch.title ?? 'Live Channel'),
    kind: 'LIVE',
    category: 'live' as const,
    rating: String(ch.rating ?? 'PG'),
    year: 2026,
    durationSec: 0,
    durationLabel: 'LIVE',
    isLive: true,
    streamUrl: String(ch['streamUrl'] ?? OPEN_REFERENCE_STREAM_CATALOG.angelOne.url),
    streamFormat: (String(ch['streamFormat'] ?? 'dash') as 'dash' | 'hls' | 'direct'),
    posterUrl: typeof ch.posterUrl === 'string' ? ch.posterUrl : buildCinemaArtworkDataUri('live'),
    backdropUrl: typeof ch.backdropUrl === 'string' ? ch.backdropUrl : buildCinemaArtworkDataUri('live'),
    synopsis: '24/7 linear open-source broadcast channel with instant live-edge playback.',
  })),
);

const JELLYFIN_ITEMS: ReadonlyArray<WorkbenchSampleItem> = Object.freeze([
  ...SAMPLE_ITEMS,
  ...LIVE_WORKBENCH_ITEMS.slice(0, 2),
]);

const OTT_ITEMS: ReadonlyArray<WorkbenchSampleItem> = Object.freeze([
  {
    id: 'ott-sintel',
    title: 'Sintel — Simulcast Director Cut (Open Anime)',
    kind: 'ANIME SIMULCAST',
    category: 'anime',
    rating: 'PG-13',
    year: 2026,
    durationSec: 888,
    durationLabel: '15m',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.sintel.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.sintel.format,
    posterUrl: buildCinemaArtworkDataUri('sintel'),
    backdropUrl: buildCinemaArtworkDataUri('sintel'),
    previewUrl: OPEN_REFERENCE_STREAM_CATALOG.elephantsDream.url,
    progressPct: 18,
    synopsis: 'Streaming OTT premiere demonstrating JWT bearer auth, concurrency leases, and multi-track MPEG-DASH anime playback.',
    skipSegments: [{ label: 'Opening', startSec: 15, endSec: 65 }],
  },
  {
    id: 'ott-superman',
    title: 'Fleischer Action Anthology: Man of Tomorrow',
    kind: 'CLASSIC ANIME',
    category: 'anime',
    rating: 'PG',
    year: 1941,
    durationSec: 620,
    durationLabel: '10m',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.superman1941.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.superman1941.format,
    posterUrl: buildCinemaArtworkDataUri('fleischer'),
    backdropUrl: buildCinemaArtworkDataUri('fleischer'),
    synopsis: 'Restored public-domain 1941 action classic showcasing hand-drawn combat choreography.',
  },
  {
    id: 'ott-boxing-louis',
    title: 'Heavyweight Legends: The Joe Louis Story',
    kind: 'BOXING PPV ARCHIVE',
    category: 'combat',
    rating: 'PG',
    year: 1953,
    durationSec: 5280,
    durationLabel: '88m',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.joeLouis.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.joeLouis.format,
    posterUrl: buildCinemaArtworkDataUri('boxing'),
    backdropUrl: buildCinemaArtworkDataUri('boxing'),
    synopsis: 'Classic public-domain championship boxing retrospective featuring archival heavyweight bouts.',
  },
  {
    id: 'ott-combat-grappling',
    title: 'Combat Arena: Championship Grappling & Takedowns',
    kind: 'MMA / GRAPPLING',
    category: 'combat',
    rating: 'PG',
    year: 2022,
    durationSec: 3600,
    durationLabel: '60m',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.combatWrestling.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.combatWrestling.format,
    posterUrl: buildCinemaArtworkDataUri('grappling'),
    backdropUrl: buildCinemaArtworkDataUri('grappling'),
    synopsis: 'Full Creative Commons combat grappling dual meet featuring high-pace takedowns and scrambles.',
  },
  {
    id: 'ott-sparring',
    title: 'Sweet Science: Ringside Boxing Sparring',
    kind: 'BOXING TRAINING',
    category: 'combat',
    rating: 'PG',
    year: 2024,
    durationSec: 1840,
    durationLabel: '31m',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.boxingSparring.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.boxingSparring.format,
    posterUrl: buildCinemaArtworkDataUri('sparring'),
    backdropUrl: buildCinemaArtworkDataUri('sparring'),
    synopsis: 'Open ringside sparring footage highlighting inside-pocket combinations and ring craft.',
  },
  {
    id: 'ott-tos',
    title: 'Tears of Steel — Cyberpunk Mecha Uprising',
    kind: 'SCI-FI ORIGINAL',
    category: 'scifi',
    rating: 'PG-13',
    year: 2025,
    durationSec: 734,
    durationLabel: '12m',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.tearsOfSteel.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.tearsOfSteel.format,
    posterUrl: buildCinemaArtworkDataUri('cyberpunk'),
    backdropUrl: buildCinemaArtworkDataUri('cyberpunk'),
    synopsis: 'CC-BY cyberpunk sci-fi action film streamed in adaptive MPEG-DASH with TTML/WebVTT captions.',
  },
  {
    id: 'ott-elephants',
    title: 'Elephants Dream — Biomechanical Labyrinth',
    kind: 'ANIME FEATURE',
    category: 'anime',
    rating: 'PG',
    year: 2025,
    durationSec: 653,
    durationLabel: '11m',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.elephantsDream.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.elephantsDream.format,
    posterUrl: buildCinemaArtworkDataUri('clockwork'),
    backdropUrl: buildCinemaArtworkDataUri('clockwork'),
    synopsis: 'Surreal CC-BY animated sci-fi feature inside an endless clockwork machine.',
  },
  {
    id: 'ott-bbb-hls',
    title: 'Big Buck Bunny — High-Motion Action (HLS)',
    kind: 'ANIME COMEDY',
    category: 'anime',
    rating: 'G',
    year: 2025,
    durationSec: 596,
    durationLabel: '10m',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.bigBuckBunnyHls.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.bigBuckBunnyHls.format,
    posterUrl: buildCinemaArtworkDataUri('forest'),
    backdropUrl: buildCinemaArtworkDataUri('forest'),
    synopsis: 'High-motion adaptive HLS comedy showdown for benchmarking smooth 60fps playback.',
  },
  {
    id: 'ott-angel-one',
    title: 'Angel One — Galactic Federation Dispatch',
    kind: 'SCI-FI SERIES',
    category: 'scifi',
    rating: 'PG',
    year: 2026,
    durationSec: 1200,
    durationLabel: '20m',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.angelOne.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.angelOne.format,
    posterUrl: buildCinemaArtworkDataUri('space'),
    backdropUrl: buildCinemaArtworkDataUri('space'),
    synopsis: 'Multi-language space drama reference stream for testing live subtitle and audio-track selection.',
  },
  {
    id: 'ott-helio',
    title: 'Heliocentrism — Deep Space Optics Documentary',
    kind: 'DOCUMENTARY',
    category: 'documentary',
    rating: 'G',
    year: 2026,
    durationSec: 2100,
    durationLabel: '35m',
    streamUrl: OPEN_REFERENCE_STREAM_CATALOG.heliocentrism.url,
    streamFormat: OPEN_REFERENCE_STREAM_CATALOG.heliocentrism.format,
    posterUrl: buildCinemaArtworkDataUri('optics'),
    backdropUrl: buildCinemaArtworkDataUri('optics'),
    synopsis: 'Open science documentary examining planetary mechanics and adaptive video telemetry.',
  },
  ...LIVE_WORKBENCH_ITEMS.slice(2),
]);

/** Loads a live DI backend snapshot (`jellyfin` or `ott`) with 12+ distinct multi-stream items. */
export async function loadWorkbenchBackendSnapshot(
  flavor: string,
): Promise<WorkbenchBackendSnapshot> {
  const normalized: 'jellyfin' | 'ott' = flavor === 'ott' ? 'ott' : 'jellyfin';
  const seed = normalized === 'jellyfin' ? JELLYFIN_ITEMS : OTT_ITEMS;
  const adapter = createInMemoryBackendAdapter({
    flavor: normalized === 'jellyfin' ? 'jellyfin' : 'streaming-ott',
    items: seed,
  });

  const profiles = await adapter.profiles.list();
  const capabilitiesSummary =
    normalized === 'jellyfin'
      ? 'Jellyfin Server DI · DirectPlay · SyncPlay · Live TV'
      : 'Streaming OTT DI · SVOD Leases · Multi-Profile · SSAI';

  return Object.freeze({
    flavor: normalized,
    backendId: adapter.id,
    label: adapter.label,
    items: seed,
    profiles: profiles.length > 0 ? profiles : [{ id: 'p-1', name: 'Primary', maturity: 'All Ages' }],
    capabilitiesSummary,
  });
}
