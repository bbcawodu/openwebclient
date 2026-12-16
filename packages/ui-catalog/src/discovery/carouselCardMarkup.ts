import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { getActiveTheme } from '@openwebclient/ui-kit/theme';
import type { CarouselCardItem } from './SbcCarousel.ts';

function pickArtworkGradient(seed: string): string {
  const palettes = getActiveTheme().palette.cardArtworkGradients;
  let hash = 0;

  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  return palettes[hash % palettes.length] ?? palettes[0] ?? 'linear-gradient(135deg, #2b0a4d, #ff2a85, #ffd447)';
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
