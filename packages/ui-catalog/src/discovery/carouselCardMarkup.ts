import { escapeHtml, sanitizeCssUrl } from '@openwebclient/ui-kit/dom-utils';
import { getActiveTheme } from '@openwebclient/ui-kit/theme';

/** Focusable catalog rail card item rendered inside `SbcCarousel`. */
export interface CarouselCardItem {
  id: string;
  title: string;
  kind?: string;
  rating?: string;
  year?: number | null;
  durationLabel?: string;
  posterUrl?: string;
  backdropUrl?: string;
  progressPct?: number;
  [key: string]: unknown;
}

const PLAY_TRIANGLE_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
  '<polygon points="7 4 20 12 7 20 7 4"/></svg>';

function pickArtworkGradient(seed: string): string {
  const palettes = getActiveTheme().palette.cardArtworkGradients;
  let hash = 0;

  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  return palettes[hash % palettes.length] ?? palettes[0] ?? 'linear-gradient(135deg, #141722, #232a3b)';
}

/** Renders the 16:9 cinema artwork card markup for a single `SbcCarousel` entry. */
export function renderCarouselCardHtml(item: CarouselCardItem): string {
  const durText = item.durationLabel || '45m';
  const isLive = durText.toUpperCase() === 'LIVE' || item.kind?.toUpperCase() === 'LIVE';
  const artUrl = sanitizeCssUrl(item.posterUrl || (typeof item.backdropUrl === 'string' ? item.backdropUrl : ''));
  const thumbBg = artUrl
    ? `background-image: url('${artUrl}'); background-size: cover; background-position: center;`
    : `background: ${pickArtworkGradient(`${item.id}-${item.title}`)};`;

  const progressPct =
    typeof item.progressPct === 'number' && item.progressPct > 0
      ? Math.min(100, Math.max(0, Math.round(item.progressPct)))
      : 0;
  const yearPart = typeof item.year === 'number' && item.year > 0 ? ` · ${item.year}` : '';

  return `
    <button type="button" class="card" data-id="${escapeHtml(item.id)}">
      <div class="thumb" style="${thumbBg}">
        <span class="kind">${escapeHtml(item.kind || 'MEDIA')}</span>
        <span class="thumb-play" aria-hidden="true">${PLAY_TRIANGLE_SVG}</span>
        <span class="dur ${isLive ? 'live' : ''}">${escapeHtml(durText)}</span>
        ${progressPct > 0 ? `<div class="progress-track"><div class="progress-fill" style="width:${progressPct}%"></div></div>` : ''}
      </div>
      <div class="info">
        <div class="title">${escapeHtml(item.title)}</div>
        <div class="meta">${escapeHtml(item.rating || 'NR')}${escapeHtml(yearPart)} · ${escapeHtml(durText)}</div>
      </div>
    </button>
  `;
}
