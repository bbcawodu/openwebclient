export const WORKBENCH_DEMO_STREAM =
  'https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd';

export const WORKBENCH_ROUTES = Object.freeze([
  { path: '/', name: 'home' },
  { path: '/browse', name: 'browse' },
  { path: '/search', name: 'search' },
  { path: '/watchlist', name: 'watchlist' },
  { path: '/settings', name: 'settings' },
  { path: '/items/:id', name: 'details' },
]);

export const SAMPLE_ITEMS = Object.freeze([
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
