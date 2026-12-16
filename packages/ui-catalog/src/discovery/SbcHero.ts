import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '@openwebclient/ui-kit/dom-utils';
import { getActiveTheme, subscribeTheme } from '@openwebclient/ui-kit/theme';

/** Featured showcase title metadata displayed in the `SbcHero` banner. */
export interface HeroItemLike {
  id: string;
  title: string;
  synopsis?: string;
  rating?: string;
  year?: number | string | null;
  kind?: string;
  durationLabel?: string;
  backdropUrl?: string;
  [key: string]: unknown;
}

const DEFAULT_HERO_ITEM: HeroItemLike = Object.freeze({
  id: 'featured-1',
  title: 'Featured Program',
  synopsis:
    'Unbranded reference media item composed for browser, Smart TV, and game console clients.',
  rating: 'PG',
  year: 2026,
  kind: 'FEATURE',
  durationLabel: '60m',
});

export class SbcHero extends BaseElement {
  private _item: HeroItemLike | null = null;

  set item(val: HeroItemLike | null | undefined) {
    this._item = val || null;
    this.render();
  }

  connectedCallback(): void {
    this.registerCleanup(subscribeTheme(() => this.render()));
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const item = this._item || DEFAULT_HERO_ITEM;
    const theme = getActiveTheme();
    const kind = typeof item.kind === 'string' && item.kind ? item.kind : 'FEATURED';
    const dur = typeof item.durationLabel === 'string' && item.durationLabel ? ` · ${item.durationLabel}` : '';
    const bgStyle =
      typeof item.backdropUrl === 'string' && item.backdropUrl
        ? `background-image: linear-gradient(96deg, rgba(11,6,23,0.95) 0%, rgba(23,13,48,0.74) 54%, rgba(255,42,133,0.22) 100%), url('${escapeHtml(item.backdropUrl)}'); background-size: cover; background-position: center;`
        : 'background: var(--sbc-hero-gradient, linear-gradient(120deg, #120626 0%, #2b0f52 52%, #4a1268 100%));';

    root.innerHTML = `
      <style>
        @keyframes heroRise {
          from { opacity: 0; transform: translateY(10px) scale(0.99); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes ctaSheen {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .hero {
          position: relative; overflow: hidden; min-height: 295px;
          display: flex; flex-direction: column; justify-content: flex-end;
          border: 1px solid var(--sbc-border-strong, rgba(255,42,133,0.52));
          border-radius: var(--sbc-radius-lg, 20px);
          padding: 2.2rem 2.4rem; color: var(--sbc-text, #fff9ec);
          font-family: var(--sbc-font-sans, system-ui, -apple-system, sans-serif);
          box-shadow: var(--sbc-hero-shadow, 0 26px 64px rgba(8,2,24,0.78));
          animation: heroRise var(--sbc-duration-slow, 420ms) var(--sbc-ease-dramatic, cubic-bezier(0.16, 1, 0.3, 1));
        }
        .hero::before {
          content: ''; position: absolute; inset: 0 0 auto 0; height: 3px;
          background: var(--sbc-brand-badge-gradient, linear-gradient(135deg, #ffd447, #ff2a85, #00e5ff));
          opacity: 0.95; pointer-events: none;
        }
        .hero::after {
          content: ''; position: absolute; inset: auto -10% -40% auto; width: 320px; height: 320px;
          border-radius: 999px; background: radial-gradient(circle, rgba(255,212,71,0.22), transparent 68%);
          pointer-events: none;
        }
        .eyebrow { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; margin-bottom: 0.75rem; position: relative; z-index: 1; }
        .pill {
          font-size: 0.72rem; font-weight: 800; letter-spacing: var(--sbc-eyebrow-tracking, 0.1em); text-transform: uppercase;
          padding: 0.26rem 0.68rem; border-radius: var(--sbc-radius-pill, 999px);
          background: var(--sbc-brand-badge-gradient, linear-gradient(135deg, #ffd447, #ff2a85));
          color: var(--sbc-on-primary, #1a0a2e); box-shadow: 0 4px 14px rgba(255,42,133,0.32);
        }
        .brand-tag {
          font-size: 0.68rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase;
          padding: 0.22rem 0.6rem; border-radius: var(--sbc-radius-pill, 999px);
          border: 1px solid var(--sbc-border-accent, #ffd447); color: var(--sbc-primary, #ffd447);
          background: rgba(11, 6, 23, 0.55);
        }
        .meta { font-size: 0.86rem; color: var(--sbc-text-secondary, #f3d9ff); font-weight: 600; }
        h2 {
          position: relative; z-index: 1; margin: 0 0 0.7rem;
          font-family: var(--sbc-font-display, system-ui, sans-serif);
          font-size: clamp(1.75rem, 3.1vw, 2.65rem); font-weight: var(--sbc-display-weight, 900);
          letter-spacing: var(--sbc-display-tracking, -0.025em); line-height: 1.08;
          text-shadow: 0 4px 20px rgba(9, 4, 20, 0.65);
        }
        p {
          position: relative; z-index: 1; margin: 0 0 1.45rem;
          color: var(--sbc-text-secondary, #f3d9ff); max-width: 58ch; font-size: 1rem; line-height: 1.55;
        }
        .actions { display: flex; gap: 0.85rem; flex-wrap: wrap; align-items: center; position: relative; z-index: 1; }
        button {
          padding: 0.78rem 1.5rem; border-radius: var(--sbc-radius-md, 14px); border: 2px solid transparent;
          font-weight: 800; font-size: 0.95rem; letter-spacing: 0.01em; cursor: pointer;
          transition: transform var(--sbc-duration-fast, 140ms) var(--sbc-ease-spring, ease),
            box-shadow var(--sbc-duration-fast, 140ms) ease, background var(--sbc-duration-fast, 140ms) ease;
        }
        button.play {
          background: var(--sbc-cta-gradient, linear-gradient(110deg, #ffd447, #ff2a85));
          background-size: 180% 180%; color: var(--sbc-on-primary, #1a0a2e);
          box-shadow: 0 10px 26px rgba(255, 42, 133, 0.38);
          animation: ctaSheen 6s ease infinite;
        }
        button.play:hover { transform: translateY(-2px) scale(1.03); box-shadow: var(--sbc-card-hover-shadow, 0 16px 32px rgba(255,42,133,0.45)); }
        button.secondary {
          background: var(--sbc-surface-glass, rgba(23,13,48,0.78)); color: var(--sbc-text, #fff9ec);
          border-color: var(--sbc-border, rgba(255,212,71,0.28)); backdrop-filter: blur(8px);
        }
        button.secondary:hover {
          background: var(--sbc-surface-elevated, #2c1756); border-color: var(--sbc-border-accent, #ffd447);
          transform: translateY(-2px);
        }
        button:focus-visible { border-color: var(--sbc-border-accent, #ffd447); outline: none; box-shadow: var(--sbc-focus-glow, 0 0 0 3px rgba(255,212,71,0.5)); }
      </style>
      <section class="hero" style="${bgStyle}">
        <div class="eyebrow">
          <span class="pill">${escapeHtml(kind)}</span>
          <span class="brand-tag">${escapeHtml(theme.brand.logoMark)} ${escapeHtml(theme.brand.badgeText)}</span>
          <span class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.year || '')}${escapeHtml(dur)}</span>
        </div>
        <h2>${escapeHtml(item.title)}</h2>
        <p>${escapeHtml(item.synopsis || '')}</p>
        <div class="actions">
          <button type="button" class="play" data-action="play">${escapeHtml(theme.brand.playCtaLabel)}</button>
          <button type="button" class="secondary" data-action="watchlist">+ My List</button>
          <button type="button" class="secondary" data-action="details">More Info</button>
        </div>
      </section>
    `;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-hero-action', {
          action: btn.getAttribute('data-action'),
          item,
        });
      });
    });
  }
}
