import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';
import { getActiveTheme, subscribeTheme } from '../theme/index.ts';

/** Route path and label entry rendered as a navigation destination in `SbcSideNav`. */
export interface SideNavItem {
  path: string;
  label: string;
}

const DEFAULT_NAV_ITEMS: ReadonlyArray<SideNavItem> = Object.freeze([
  { path: '/', label: 'Home' },
  { path: '/browse', label: 'Browse' },
  { path: '/search', label: 'Search' },
  { path: '/watchlist', label: 'Watchlist' },
  { path: '/settings', label: 'Settings' },
]);

const ROUTE_ICONS: Readonly<Record<string, string>> = Object.freeze({
  '/': '🏠',
  '/browse': '🎬',
  '/player': '▶',
  '/search': '🔍',
  '/watchlist': '🔖',
  '/history': '🕘',
  '/live-tv': '📡',
  '/libraries': '📚',
  '/profiles': '👤',
  '/downloads': '⬇',
  '/syncplay': '👥',
  '/cast': '📺',
  '/plans': '⭐',
  '/settings': '⚙',
  '/admin': '🛠',
});

export class SbcSideNav extends BaseElement {
  private _items: ReadonlyArray<SideNavItem> | null = null;
  private _activePath = '/';

  set items(list: ReadonlyArray<SideNavItem> | null | undefined) {
    this._items = Array.isArray(list) ? list : [];
    this.render();
  }

  set activePath(path: string | null | undefined) {
    this._activePath = path || '/';
    this.render();
  }

  connectedCallback(): void {
    this.registerCleanup(subscribeTheme(() => this.render()));
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const items = this._items || DEFAULT_NAV_ITEMS;
    const active = this._activePath || '/';
    const { brand } = getActiveTheme();

    root.innerHTML = `
      <style>
        nav {
          display: flex; flex-direction: column; gap: 0.35rem;
          background: var(--sbc-surface-glass, rgba(23,13,48,0.84));
          backdrop-filter: blur(12px);
          padding: 1.2rem 0.8rem;
          border-inline-end: 1px solid var(--sbc-border, rgba(255,212,71,0.26));
          min-width: 205px; height: 100%; box-sizing: border-box;
          font-family: var(--sbc-font-sans, system-ui, -apple-system, sans-serif);
        }
        .brand {
          padding: 0.4rem 0.7rem 1rem; margin-bottom: 0.35rem;
          border-bottom: 1px solid var(--sbc-border, rgba(255,212,71,0.22));
          display: flex; align-items: center; gap: 0.65rem;
        }
        .emblem {
          width: 30px; height: 30px; border-radius: 10px;
          background: var(--sbc-brand-badge-gradient, linear-gradient(135deg, #ffd447, #ff2a85, #00e5ff));
          color: var(--sbc-on-primary, #1a0a2e); font-size: 0.95rem; font-weight: 900;
          display: grid; place-items: center; flex-shrink: 0;
          box-shadow: 0 6px 18px rgba(255, 42, 133, 0.35);
        }
        .brand-copy { display: flex; flex-direction: column; min-width: 0; }
        .brand-name {
          font-family: var(--sbc-font-display, system-ui, sans-serif);
          font-size: 1.06rem; font-weight: 900; letter-spacing: -0.02em;
          color: var(--sbc-text, #fff9ec); line-height: 1.15;
        }
        .brand-sub {
          font-size: 0.66rem; font-weight: 800; letter-spacing: 0.1em;
          text-transform: uppercase; color: var(--sbc-primary, #ffd447); margin-top: 0.12rem;
        }
        button {
          position: relative; display: flex; align-items: center; gap: 0.68rem; text-align: start;
          padding: 0.72rem 0.9rem; border-radius: var(--sbc-radius-md, 14px);
          background: transparent; color: var(--sbc-text-secondary, #f3d9ff);
          border: 2px solid transparent; cursor: pointer; font-weight: 600; font-size: 0.92rem;
          transition: transform var(--sbc-duration-fast, 140ms) var(--sbc-ease-spring, ease),
            background var(--sbc-duration-fast, 140ms) ease, color var(--sbc-duration-fast, 140ms) ease,
            border-color var(--sbc-duration-fast, 140ms) ease;
        }
        button .ico { width: 1.2rem; text-align: center; opacity: 0.92; }
        button.active {
          background: linear-gradient(95deg, rgba(255, 212, 71, 0.2), rgba(255, 42, 133, 0.2));
          color: var(--sbc-text, #fff9ec); font-weight: 800;
          border-color: var(--sbc-border-accent, #ffd447);
          box-shadow: 0 8px 22px rgba(255, 42, 133, 0.22);
        }
        button.active::before {
          content: ''; position: absolute; inset-inline-start: 4px; top: 22%; bottom: 22%; width: 3px;
          border-radius: 999px; background: var(--sbc-primary, #ffd447);
        }
        button:hover {
          background: var(--sbc-surface-alt, #241447); color: var(--sbc-text, #fff9ec);
          transform: translateX(3px);
        }
        button:focus-visible {
          outline: none; border-color: var(--sbc-border-accent, #ffd447);
          box-shadow: var(--sbc-focus-glow, 0 0 0 3px rgba(255,212,71,0.5));
        }
      </style>
      <nav aria-label="Primary Navigation">
        <div class="brand">
          <span class="emblem" aria-hidden="true">${escapeHtml(brand.logoMark)}</span>
          <span class="brand-copy">
            <span class="brand-name">${escapeHtml(brand.appName)}</span>
            <span class="brand-sub">${escapeHtml(brand.tagline)}</span>
          </span>
        </div>
        ${items
          .map((item) => {
            const ico = ROUTE_ICONS[item.path] ?? '•';
            const isActive = item.path === active;
            return `<button type="button" class="${isActive ? 'active' : ''}" aria-current="${isActive ? 'page' : 'false'}" data-path="${escapeHtml(item.path)}"><span class="ico" aria-hidden="true">${ico}</span><span>${escapeHtml(item.label)}</span></button>`;
          })
          .join('')}
      </nav>
    `;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-navigate', {
          path: btn.getAttribute('data-path'),
        });
      });
    });
  }
}
