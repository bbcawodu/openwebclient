import { mockFactory } from '@openwebclient/core/mockFactory';

export const mockVideoSource = (args: Record<string, unknown> = {}) =>
  mockFactory({
    id: 'src-001',
    url: 'https://cdn.example.invalid/streams/ep-001/master.mpd',
    format: 'dash',
    audioLocale: 'en-US',
    corruptVideo: false,
    ...args,
  })(args);

export const mockPlayerContent = (args: Record<string, unknown> = {}) =>
  mockFactory({
    id: 'ep-001',
    title: 'Pilot Episode',
    durationSec: 1440,
    synopsis: 'Opening episode fixture.',
    rating: 'TV-14',
    thumbnailUrl: 'https://cdn.example.invalid/thumbs/ep-001.jpg',
    sources: [mockVideoSource()],
    ...args,
  })(args);
