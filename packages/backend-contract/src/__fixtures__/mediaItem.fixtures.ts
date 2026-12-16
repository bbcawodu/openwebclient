import { mockFactory } from '@openwebclient/core/mockFactory';
import type { MediaItem } from '../types.ts';

export const mockMediaItem = (overrides: Partial<MediaItem> = {}): MediaItem =>
  mockFactory<MediaItem>({
    id: 'item-fixture-001',
    title: 'Fixture Series',
    kind: 'SERIES',
    libraryId: 'lib-1',
    synopsis: 'Deterministic test fixture item.',
    rating: 'TV-14',
    year: 2026,
    genres: ['Action', 'Sci-Fi'],
    durationSec: 1440,
    durationLabel: '24m',
    resumeSec: 0,
    isLive: false,
    played: false,
    isFavorite: false,
    communityRating: 8.7,
    skipSegments: [],
    seasons: [],
    episodes: [],
    tracks: [],
    artist: null,
    album: null,
  })(overrides);
