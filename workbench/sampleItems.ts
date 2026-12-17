import { resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
import type { RouteDefinition } from '@openwebclient/core';
import {
  DEFAULT_SEED_ITEMS,
  OPEN_REFERENCE_STREAM_CATALOG,
  type SkipSegment,
} from '@openwebclient/backend-contract';

/** Static catalog entry used to seed workbench hero, carousel, browse filters, and distinct video playback. */
export interface WorkbenchSampleItem {
  id: string;
  title: string;
  kind: string;
  category: 'anime' | 'combat' | 'scifi' | 'documentary' | 'live';
  rating: string;
  year: number;
  durationSec: number;
  durationLabel: string;
  isLive?: boolean;
  streamUrl: string;
  streamFormat: 'dash' | 'hls' | 'direct';
  posterUrl?: string;
  backdropUrl?: string;
  previewUrl?: string;
  progressPct?: number;
  synopsis: string;
  skipSegments?: SkipSegment[];
  [key: string]: unknown;
}

export const WORKBENCH_DEMO_STREAM = OPEN_REFERENCE_STREAM_CATALOG.sintel.url;

export const WORKBENCH_ROUTES: ReadonlyArray<RouteDefinition> = Object.freeze([
  { path: '/', name: 'home' },
  { path: '/browse', name: 'browse' },
  { path: '/live-tv', name: 'live-tv' },
  { path: '/source', name: 'source' },
  { path: '/books', name: 'books' },
  { path: '/player', name: 'player' },
  { path: '/search', name: 'search' },
  { path: '/watchlist', name: 'watchlist' },
  { path: '/profiles', name: 'profiles' },
  { path: '/settings', name: 'settings' },
  { path: '/items/:id', name: 'player' },
]);

export const WORKBENCH_NAV_ITEMS = Object.freeze([
  { path: '/', label: 'Home' },
  { path: '/browse', label: 'Browse Catalog' },
  { path: '/live-tv', label: 'Live TV (IPTV)' },
  { path: '/source', label: 'Open Media' },
  { path: '/books', label: 'Comics & Manga' },
  { path: '/player', label: 'Video Player' },
  { path: '/search', label: 'Search' },
  { path: '/watchlist', label: 'My List' },
  { path: '/profiles', label: 'Profiles' },
  { path: '/settings', label: 'Settings' },
]);

function inferCategory(genres: readonly string[] | undefined, isLive?: boolean): WorkbenchSampleItem['category'] {
  if (isLive) return 'live';
  const joined = (genres ?? []).join(' ').toLowerCase();
  if (joined.includes('boxing') || joined.includes('combat') || joined.includes('mma')) return 'combat';
  if (joined.includes('anime') || joined.includes('fantasy')) return 'anime';
  if (joined.includes('documentary') || joined.includes('science')) return 'documentary';
  return 'scifi';
}

const ITEM_ARTWORK_FILES: Readonly<Record<string, string>> = Object.freeze({
  'feature-001': 'artwork/sintel.jpg',
  'series-002': 'artwork/fleischer.jpg',
  'music-003': 'artwork/scifi.jpg',
  'doc-004': 'artwork/boxing.jpg',
  'doc-005': 'artwork/boxing.jpg',
  'doc-006': 'artwork/boxing.jpg',
  'feature-007': 'artwork/scifi.jpg',
  'doc-008': 'artwork/scifi.jpg',
  'anime-009': 'artwork/clockwork.jpg',
  'anime-010': 'artwork/forest.jpg',
  'doc-011': 'artwork/clockwork.jpg',
});

function resolveWorkbenchArt(id: string, fallback: unknown): string | undefined {
  const file = ITEM_ARTWORK_FILES[id];
  if (file) {
    return typeof window !== 'undefined' ? resolveStaticAssetUrl(file) : `./${file}`;
  }

  return typeof fallback === 'string' ? fallback : undefined;
}

export const SAMPLE_ITEMS: ReadonlyArray<WorkbenchSampleItem> = Object.freeze(
  DEFAULT_SEED_ITEMS.map((raw, idx) => {
    const id = String(raw.id ?? `item-${idx + 1}`);
    const resolvedArt = resolveWorkbenchArt(id, raw.posterUrl);

    return {
      id,
      title: String(raw.title ?? 'OpenClient Title'),
      kind: String(raw.kind ?? 'MEDIA'),
      category: inferCategory(raw.genres, raw.isLive),
      rating: String(raw.rating ?? 'PG'),
      year: Number(raw.year ?? 2026),
      durationSec: Number(raw.durationSec ?? 1200),
      durationLabel: raw.isLive ? 'LIVE' : `${Math.max(1, Math.round(Number(raw.durationSec ?? 1200) / 60))}m`,
      isLive: Boolean(raw.isLive),
      streamUrl: String(raw['streamUrl'] ?? WORKBENCH_DEMO_STREAM),
      streamFormat: (String(raw['streamFormat'] ?? 'dash') as 'dash' | 'hls' | 'direct'),
      posterUrl: resolvedArt,
      backdropUrl: resolvedArt,
      previewUrl: typeof raw.previewUrl === 'string' ? raw.previewUrl : undefined,
      progressPct:
        typeof raw.durationSec === 'number' && raw.durationSec > 0 && typeof raw.resumeSec === 'number' && raw.resumeSec > 0
          ? Math.min(100, Math.round((raw.resumeSec / raw.durationSec) * 100))
          : undefined,
      synopsis: String(raw.synopsis ?? ''),
      skipSegments: raw.skipSegments ? [...raw.skipSegments] : undefined,
    };
  }),
);
