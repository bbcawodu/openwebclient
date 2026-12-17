import type { RawMediaItemInput } from './contract.ts';
import { buildCinemaArtworkDataUri } from './seedArtwork.ts';

const LIVE_ART = buildCinemaArtworkDataUri('live');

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

/** Verified live 24/7 CORS-open public IPTV HLS (.m3u8) broadcast streams. */
export const LIVE_IPTV_STREAMS = Object.freeze({
  nhkWorld: {
    url: 'https://media-tyo.hls.nhkworld.jp/hls/wp/live/master.m3u8',
    format: 'hls' as const,
  },
  antennaAnime: {
    url: 'https://live.antenna-tv.com/anime/index.m3u8',
    format: 'hls' as const,
  },
  adnAnimation: {
    url: 'https://d3b73b34o7cvkq.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-gz2sgqzp076kf/adn.m3u8',
    format: 'hls' as const,
  },
  redBullTv: {
    url: 'https://3ea22335.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWdiX1JlZEJ1bGxUVl9ITFM/playlist.m3u8',
    format: 'hls' as const,
  },
  dwEnglish: {
    url: 'https://amg01644-amg01644c1-amgplt0343.playout.now3.amagi.tv/ts-eu-w1-n2/playlist/amg01644-amg01644c1-amgplt0343/playlist.m3u8',
    format: 'hls' as const,
  },
  alJazeeraEnglish: {
    url: 'https://live-hls-apps-aje-fa.getaj.net/AJE/index.m3u8',
    format: 'hls' as const,
  },
} as const);

/** Live linear IPTV channels mapped to verified real-time 24/7 public HLS broadcasts. */
export const DEFAULT_LIVE_CHANNELS: ReadonlyArray<RawMediaItemInput> = Object.freeze([
  {
    id: 'ch-101',
    number: '101',
    title: 'NHK World-Japan (Live IPTV)',
    kind: 'LIVE',
    isLive: true,
    posterUrl: LIVE_ART,
    backdropUrl: LIVE_ART,
    rating: 'NR',
    genres: ['Japan', 'News', 'Culture'],
    streamUrl: LIVE_IPTV_STREAMS.nhkWorld.url,
    streamFormat: LIVE_IPTV_STREAMS.nhkWorld.format,
  },
  {
    id: 'ch-102',
    number: '102',
    title: 'ANTENNA Anime 24/7 (Live IPTV)',
    kind: 'LIVE',
    isLive: true,
    posterUrl: LIVE_ART,
    backdropUrl: LIVE_ART,
    rating: 'PG',
    genres: ['Anime', 'Animation'],
    streamUrl: LIVE_IPTV_STREAMS.antennaAnime.url,
    streamFormat: LIVE_IPTV_STREAMS.antennaAnime.format,
  },
  {
    id: 'ch-103',
    number: '103',
    title: 'ADN TV+ Animation (Live IPTV)',
    kind: 'LIVE',
    isLive: true,
    posterUrl: LIVE_ART,
    backdropUrl: LIVE_ART,
    rating: 'PG',
    genres: ['Anime', 'Animation'],
    streamUrl: LIVE_IPTV_STREAMS.adnAnimation.url,
    streamFormat: LIVE_IPTV_STREAMS.adnAnimation.format,
  },
  {
    id: 'ch-104',
    number: '104',
    title: 'Red Bull TV Sports (Live IPTV)',
    kind: 'LIVE',
    isLive: true,
    posterUrl: LIVE_ART,
    backdropUrl: LIVE_ART,
    rating: 'PG',
    genres: ['Sports', 'Action'],
    streamUrl: LIVE_IPTV_STREAMS.redBullTv.url,
    streamFormat: LIVE_IPTV_STREAMS.redBullTv.format,
  },
  {
    id: 'ch-105',
    number: '105',
    title: 'DW English (Live IPTV)',
    kind: 'LIVE',
    isLive: true,
    posterUrl: LIVE_ART,
    backdropUrl: LIVE_ART,
    rating: 'NR',
    genres: ['News', 'Global'],
    streamUrl: LIVE_IPTV_STREAMS.dwEnglish.url,
    streamFormat: LIVE_IPTV_STREAMS.dwEnglish.format,
  },
  {
    id: 'ch-106',
    number: '106',
    title: 'Al Jazeera English (Live IPTV)',
    kind: 'LIVE',
    isLive: true,
    posterUrl: LIVE_ART,
    backdropUrl: LIVE_ART,
    rating: 'NR',
    genres: ['News', 'Global'],
    streamUrl: LIVE_IPTV_STREAMS.alJazeeraEnglish.url,
    streamFormat: LIVE_IPTV_STREAMS.alJazeeraEnglish.format,
  },
]);

/** Electronic Program Guide entries mapped to the live 24/7 IPTV broadcast channels. */
export const DEFAULT_EPG: ReadonlyArray<EpgProgram> = Object.freeze([
  { id: 'prog-1', channelId: 'ch-101', title: 'NHK Newsline & Japanology Live', startIso: '2026-12-16T18:00:00Z', endIso: '2026-12-16T20:00:00Z' },
  { id: 'prog-2', channelId: 'ch-102', title: '24/7 Continuous Anime Broadcast', startIso: '2026-12-16T18:00:00Z', endIso: '2026-12-16T20:00:00Z' },
  { id: 'prog-3', channelId: 'ch-103', title: 'ADN Animation Live Linear Feed', startIso: '2026-12-16T18:00:00Z', endIso: '2026-12-16T20:00:00Z' },
  { id: 'prog-4', channelId: 'ch-104', title: 'Red Bull Live Motorsport & Action Arena', startIso: '2026-12-16T18:00:00Z', endIso: '2026-12-16T20:00:00Z' },
  { id: 'prog-5', channelId: 'ch-105', title: 'DW News Global Broadcast', startIso: '2026-12-16T18:00:00Z', endIso: '2026-12-16T20:00:00Z' },
  { id: 'prog-6', channelId: 'ch-106', title: 'Al Jazeera English Live Desk', startIso: '2026-12-16T18:00:00Z', endIso: '2026-12-16T20:00:00Z' },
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
