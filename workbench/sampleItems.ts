import type { RouteDefinition } from '../src/core/types.ts';
import type { SkipSegment } from '../src/backend/types.ts';

/** Static catalog entry used to seed workbench hero, carousel, and playback demos. */
export interface WorkbenchSampleItem {
  id: string;
  title: string;
  kind: string;
  rating: string;
  year: number;
  durationSec: number;
  durationLabel: string;
  isLive?: boolean;
  synopsis: string;
  skipSegments?: SkipSegment[];
  [key: string]: unknown;
}

export const WORKBENCH_DEMO_STREAM =
  'https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd';

export const WORKBENCH_ROUTES: ReadonlyArray<RouteDefinition> = Object.freeze([
  { path: '/', name: 'home' },
  { path: '/browse', name: 'browse' },
  { path: '/search', name: 'search' },
  { path: '/watchlist', name: 'watchlist' },
  { path: '/settings', name: 'settings' },
  { path: '/items/:id', name: 'details' },
]);

export const SAMPLE_ITEMS: ReadonlyArray<WorkbenchSampleItem> = Object.freeze([
  {
    id: 'item-1',
    title: 'Orbital Mechanics Documentary',
    kind: 'FEATURE',
    rating: 'PG',
    year: 2026,
    durationSec: 3600,
    durationLabel: '60m',
    synopsis:
      'Unbranded reference media stream demonstrating unified browser, TV, and console playback.',
    skipSegments: [{ label: 'Intro', startSec: 15, endSec: 65 }],
  },
  {
    id: 'item-2',
    title: 'Distributed Systems Lecture Series',
    kind: 'SERIES',
    rating: 'G',
    year: 2026,
    durationSec: 2400,
    durationLabel: '40m',
    synopsis: 'Open educational catalog item for cross-client testing.',
  },
  {
    id: 'item-3',
    title: 'Live Signal Test Feed',
    kind: 'LIVE',
    rating: 'NR',
    year: 2026,
    durationSec: 0,
    durationLabel: 'LIVE',
    isLive: true,
    synopsis: 'Simulated live linear transport state.',
  },
]);
