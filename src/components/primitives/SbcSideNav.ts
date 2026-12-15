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
          display: flex; flex-direction: column; gap: 0.35rem;
          background: var(--sbc-surface, #0f172a); padding: 0.75rem;
          border-right: 1px solid #1e293b; min-width: 170px;
          font-family: system-ui, sans-serif;
        }
        button {
          text-align: left; padding: 0.6rem 0.75rem; border-radius: 6px;
          background: transparent; color: #cbd5e1; border: 2px solid transparent;
          cursor: pointer; font-weight: 500;
        }
        button.active { background: #1e293b; color: #f8fafc; font-weight: 700; }
        button:focus-visible, button:hover { border-color: #38bdf8; outline: none; color: #fff; }
      </style>
      <nav aria-label="Primary Navigation">
        ${items
          .map(
            (item) =>
              `<button type="button" class="${item.path === active ? 'active' : ''}" data-path="${escapeHtml(item.path)}">${escapeHtml(item.label)}</button>`,
          )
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
