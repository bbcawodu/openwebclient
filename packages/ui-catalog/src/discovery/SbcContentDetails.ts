import type { MediaEpisode } from '@openwebclient/backend-contract/types';
import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
  sanitizeCssUrl,
} from '@openwebclient/ui-kit/dom-utils';
import { CONTENT_DETAILS_STYLES } from './contentDetailsStyles.ts';

/** Season selector tab entry rendered by `SbcContentDetails`. */
export interface ContentSeasonLike {
  id: string;
  title: string;
}

/** Episode entry with optional anime episode number, watched state, and resume progress. */
export interface ContentEpisodeLike extends MediaEpisode {
  episodeNumber?: number;
  watched?: boolean;
  progressPct?: number;
}

/** Title synopsis, artwork, seasons, and episode list rendered by `SbcContentDetails`. */
export interface ContentDetailsItem {
  id?: string;
  title?: string;
  rating?: string;
  year?: number | string | null;
  synopsis?: string;
  posterUrl?: string;
  backdropUrl?: string;
  seasons?: ReadonlyArray<ContentSeasonLike>;
  activeSeasonId?: string | null;
  episodes?: ReadonlyArray<ContentEpisodeLike>;
  [key: string]: unknown;
}

export class SbcContentDetails extends BaseElement {
  private _item: ContentDetailsItem | null = null;

  set item(val: ContentDetailsItem | null | undefined) {
    this._item = val || null;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const item = this._item;
    if (!item) {
      root.innerHTML = '';
      return;
    }

    const seasons = Array.isArray(item.seasons) ? item.seasons : [];
    const episodes = Array.isArray(item.episodes) ? item.episodes : [];
    const safeBackdrop = sanitizeCssUrl(item.backdropUrl);
    const backdropStyle = safeBackdrop
      ? `background-image: linear-gradient(120deg, rgba(11, 12, 16, 0.92), rgba(14, 16, 23, 0.82)), url('${safeBackdrop}');`
      : '';

    root.innerHTML = `
      <style>${CONTENT_DETAILS_STYLES}</style>
      <div class="panel">
        <div class="hero-band" style="${backdropStyle}">
          ${item.posterUrl ? `<img class="poster" src="${escapeHtml(item.posterUrl)}" alt="${escapeHtml(item.title || 'Poster')}" />` : ''}
          <div>
            <h2>${escapeHtml(item.title)}</h2>
            <div class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.year || '')} · ${seasons.length > 0 ? `${seasons.length} season(s) · ` : ''}${episodes.length} episodes</div>
            <p>${escapeHtml(item.synopsis || '')}</p>
            <div class="actions">
              <button type="button" class="primary" data-action="play">Play</button>
              <button type="button" data-action="watchlist">Toggle Watchlist</button>
              <button type="button" data-action="download">Download Offline</button>
            </div>
          </div>
        </div>
        <div class="body">
          ${
            seasons.length > 0
              ? `<div class="seasons" role="tablist" aria-label="Seasons">${seasons
                  .map(
                    (s) =>
                      `<button type="button" role="tab" aria-selected="${s.id === item.activeSeasonId ? 'true' : 'false'}" class="${s.id === item.activeSeasonId ? 'season-active' : ''}" data-season="${escapeHtml(s.id)}">${escapeHtml(s.title)}</button>`,
                  )
                  .join('')}</div>`
              : ''
          }
          <ul class="ep-list">
            ${episodes
              .map((ep, idx) => {
                const epCode = `E${String(ep.episodeNumber ?? idx + 1).padStart(2, '0')}`;
                const pct = typeof ep.progressPct === 'number' ? ep.progressPct : 0;
                const badge = ep.watched ? '✓ Watched' : ep.durationLabel || '24m';
                return `<li>
                  <button type="button" class="ep-btn" data-episode="${escapeHtml(ep.id)}">
                    <span class="ep-num">${epCode}</span>
                    <span>${escapeHtml(ep.title)}</span>
                    <span class="ep-meta">${escapeHtml(badge)}</span>
                    ${pct > 0 ? `<span class="ep-bar"><span class="ep-bar-fill" style="width:${pct}%"></span></span>` : ''}
                  </button>
                </li>`;
              })
              .join('')}
          </ul>
        </div>
      </div>
    `;

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-details-action', { action: btn.getAttribute('data-action'), item });
      });
    });

    root.querySelectorAll('button[data-season]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const seasonId = btn.getAttribute('data-season');
        emitComponentEvent(this, 'sbc-select-season', { item, seasonId });
      });
    });

    root.querySelectorAll('button[data-episode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const epId = btn.getAttribute('data-episode');
        const episode = episodes.find((e) => e.id === epId);
        emitComponentEvent(this, 'sbc-select-episode', { item, episode });
      });
    });
  }
}
