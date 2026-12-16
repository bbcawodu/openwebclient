import { escapeHtml } from '../domUtils.ts';
import type { CarouselCardItem } from './SbcCarousel.ts';

const ARTWORK_PALETTES = [
  'linear-gradient(135deg, #0f172a 0%, #1d4ed8 52%, #0ea5e9 100%)',
  'linear-gradient(135deg, #1e1b4b 0%, #6d28d9 52%, #ec4899 100%)',
  'linear-gradient(135deg, #064e3b 0%, #0f766e 52%, #14b8a6 100%)',
  'linear-gradient(135deg, #451a03 0%, #b45309 52%, #f59e0b 100%)',
  'linear-gradient(135deg, #3b0764 0%, #9d174d 52%, #f43f5e 100%)',
  'linear-gradient(135deg, #172554 0%, #3730a3 52%, #6366f1 100%)',
];

function pickArtworkGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return ARTWORK_PALETTES[hash % ARTWORK_PALETTES.length] ?? ARTWORK_PALETTES[0]!;
}

/** Renders the 16:9 interactive card markup for a single `SbcCarousel` entry. */
export function renderCarouselCardHtml(item: CarouselCardItem): string {
  const durText = item.durationLabel || '45m';
  const isLive = durText.toUpperCase() === 'LIVE' || item.kind?.toUpperCase() === 'LIVE';
  const thumbBg = item.posterUrl
    ? `background: url('${escapeHtml(item.posterUrl)}') center/cover no-repeat;`
    : `background: ${pickArtworkGradient(`${item.id}-${item.title}`)};`;

  return `
    <button type="button" class="card" data-id="${escapeHtml(item.id)}">
      <div class="thumb" style="${thumbBg}">
        <span class="kind">${escapeHtml(item.kind || 'MEDIA')}</span>
        <span class="thumb-play" aria-hidden="true">▶</span>
        <span class="dur ${isLive ? 'live' : ''}">${escapeHtml(durText)}</span>
      </div>
      <div class="info">
        <div class="title">${escapeHtml(item.title)}</div>
        <div class="meta">${escapeHtml(item.rating || 'NR')} · Click to watch or inspect</div>
      </div>
    </button>
  `;
}
