import type { RouteDefinition } from '@openwebclient/core';
import type { SkipSegment } from '@openwebclient/backend-contract';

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
  { path: '/player', label: 'Video Player' },
  { path: '/search', label: 'Search' },
  { path: '/watchlist', label: 'My List' },
  { path: '/profiles', label: 'Profiles' },
  { path: '/settings', label: 'Settings' },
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
      'Press Play Now to stream live MPEG-DASH adaptive video with WebVTT captions, QoS HUD, and skip-intro markers.',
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
    synopsis: 'Zero-framework 16:9 card rails designed for keyboard, mouse, touch, and TV D-pad navigation.',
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
    synopsis: 'Simulated live linear transport state with live badge and channel metadata.',
  },
  {
    id: 'item-4',
    title: 'Deep Ocean Hydrothermal Vents',
    kind: 'DOCUMENTARY',
    rating: 'PG',
    year: 2025,
    durationSec: 3120,
    durationLabel: '52m',
    synopsis: 'Reference 4K HDR showcase for adaptive bitrate and buffer telemetry inspection.',
  },
]);
