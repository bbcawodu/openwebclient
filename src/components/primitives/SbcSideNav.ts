import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';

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
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const items = this._items || DEFAULT_NAV_ITEMS;
    const active = this._activePath || '/';

    root.innerHTML = `
      <style>
        nav {
          display: flex; flex-direction: column; gap: 0.3rem;
          background: var(--sbc-surface, #090d16); padding: 1.1rem 0.75rem;
          border-right: 1px solid rgba(148,163,184,0.14); min-width: 195px; height: 100%;
          box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif;
        }
        .brand {
          font-size: 1.05rem; font-weight: 800; letter-spacing: -0.02em;
          color: #f8fafc; padding: 0.35rem 0.75rem 0.95rem; margin-bottom: 0.25rem;
          border-bottom: 1px solid rgba(148,163,184,0.14);
          display: flex; align-items: center; gap: 0.5rem;
        }
        .dot { width: 10px; height: 10px; border-radius: 999px; background: #38bdf8; display: inline-block; }
        button {
          display: flex; align-items: center; gap: 0.65rem; text-align: left;
          padding: 0.68rem 0.85rem; border-radius: 10px;
          background: transparent; color: #cbd5e1; border: 2px solid transparent;
          cursor: pointer; font-weight: 500; font-size: 0.92rem;
          transition: background 120ms ease, color 120ms ease;
        }
        button .ico { width: 1.15rem; text-align: center; opacity: 0.9; }
        button.active {
          background: rgba(56,189,248,0.16); color: #ffffff; font-weight: 700;
          border-color: rgba(56,189,248,0.4);
        }
        button:focus-visible, button:hover {
          background: rgba(30,41,59,0.9); color: #ffffff; outline: none;
        }
        button:focus-visible { border-color: #38bdf8; }
      </style>
      <nav aria-label="Primary Navigation">
        <div class="brand"><span class="dot" aria-hidden="true"></span>OpenClient</div>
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
