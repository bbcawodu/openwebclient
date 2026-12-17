import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';
import { getActiveTheme, subscribeTheme } from '../theme/index.ts';
import { SIDE_NAV_STYLES } from './sideNavStyles.ts';

/** Route path and label entry rendered as a navigation destination in `SbcSideNav`. */
export interface SideNavItem {
  path: string;
  label: string;
}

const DEFAULT_NAV_ITEMS: ReadonlyArray<SideNavItem> = Object.freeze([
  { path: '/', label: 'Home' },
  { path: '/browse', label: 'Browse' },
  { path: '/source', label: 'Open Media' },
  { path: '/search', label: 'Search' },
  { path: '/watchlist', label: 'Watchlist' },
  { path: '/settings', label: 'Settings' },
]);

const ROUTE_ICONS: Readonly<Record<string, string>> = Object.freeze({
  '/': '🏠',
  '/browse': '🎬',
  '/source': '📂',
  '/books': '📚',
  '/player': '▶',
  '/search': '🔍',
  '/watchlist': '🔖',
  '/history': '🕘',
  '/live-tv': '📡',
  '/libraries': '🗂',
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
  private _collapsible = false;
  private _menuOpen = false;

  set items(list: ReadonlyArray<SideNavItem> | null | undefined) {
    this._items = Array.isArray(list) ? list : [];
    this.render();
  }

  set activePath(path: string | null | undefined) {
    this._activePath = path || '/';
    this.render();
  }

  get collapsible(): boolean {
    return this._collapsible;
  }

  set collapsible(value: boolean) {
    const next = Boolean(value);
    if (this._collapsible === next) return;
    this._collapsible = next;
    this.toggleAttribute?.('collapsible', next);
    if (!next && this._menuOpen) {
      this._menuOpen = false;
      this.toggleAttribute?.('menu-open', false);
    }
    this.render();
  }

  get menuOpen(): boolean {
    return this._menuOpen;
  }

  set menuOpen(value: boolean) {
    const next = Boolean(value);
    if (this._menuOpen === next) return;
    this._menuOpen = next;
    this.toggleAttribute?.('menu-open', next);
    this.render();
  }

  openMenu(): void {
    this.setUserMenuOpen(true);
  }

  closeMenu(): void {
    this.setUserMenuOpen(false);
  }

  toggleMenu(): void {
    this.setUserMenuOpen(!this._menuOpen);
  }

  private setUserMenuOpen(next: boolean): void {
    if (this._menuOpen === next) return;
    this._menuOpen = next;
    this.toggleAttribute?.('menu-open', next);
    this.render();
    emitComponentEvent(this, 'sbc-nav-toggle', { open: next });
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
    const activeItem = items.find((item) => item.path === active) ?? items[0];
    const { brand } = getActiveTheme();

    root.innerHTML = `
      <style>${SIDE_NAV_STYLES}</style>
      <div class="mobile-bar">
        <div class="mobile-start">
          <button
            type="button"
            class="menu-btn"
            data-nav-toggle="true"
            aria-expanded="${this._menuOpen ? 'true' : 'false'}"
            aria-controls="sbc-primary-nav"
            aria-label="${this._menuOpen ? 'Close navigation menu' : 'Open navigation menu'}"
          >☰ Menu</button>
          <span class="emblem" aria-hidden="true">${escapeHtml(brand.logoMark)}</span>
          <span class="brand-name">${escapeHtml(brand.appName)}</span>
        </div>
        <span class="mobile-active-pill">${escapeHtml(activeItem?.label ?? 'Home')}</span>
      </div>
      <div class="drawer-backdrop" data-nav-backdrop="true" aria-hidden="true"></div>
      <nav id="sbc-primary-nav" aria-label="Primary Navigation">
        <div class="brand">
          <span class="emblem" aria-hidden="true">${escapeHtml(brand.logoMark)}</span>
          <span class="brand-copy">
            <span class="brand-name">${escapeHtml(brand.appName)}</span>
            <span class="brand-sub">${escapeHtml(brand.tagline)}</span>
          </span>
          <button type="button" class="close-btn" data-nav-close="true" aria-label="Close navigation menu">✕</button>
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

    root.querySelector('[data-nav-toggle]')?.addEventListener('click', () => this.toggleMenu());
    root.querySelector('[data-nav-close]')?.addEventListener('click', () => this.closeMenu());
    root.querySelector('[data-nav-backdrop]')?.addEventListener('click', () => this.closeMenu());

    root.querySelectorAll('button[data-path]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this._menuOpen) this.setUserMenuOpen(false);
        emitComponentEvent(this, 'sbc-navigate', { path: btn.getAttribute('data-path') });
      });
    });
  }
}
