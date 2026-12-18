import {
  BaseElement,
  bindRovingFocusRow,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';
import { getActiveTheme, subscribeTheme } from '../theme/index.ts';
import {
  CHEVRON_DOWN_SVG,
  CLOSE_ICON_SVG,
  DEFAULT_NAV_ITEMS,
  MENU_ICON_SVG,
  renderNavButtonHtml,
  type SideNavItem,
} from './sideNavIcons.ts';
import { SIDE_NAV_STYLES } from './sideNavStyles.ts';

export type { SideNavItem } from './sideNavIcons.ts';

/** Adaptive navigation layout mode for desktop web, 10-foot TV, mobile bottom bar/drawer, and classic sidebar shells. */
export type SideNavLayout = 'top-bar' | 'rail' | 'drawer' | 'bottom-bar' | 'sidebar';

const TOP_BAR_PRIMARY_LIMIT = 5;

export class SbcSideNav extends BaseElement {
  static get observedAttributes(): string[] {
    return ['layout'];
  }

  private _items: ReadonlyArray<SideNavItem> | null = null;
  private _activePath = '/';
  private _collapsible = false;
  private _menuOpen = false;
  private _layout: SideNavLayout = 'sidebar';
  private _moreOpen = false;

  attributeChangedCallback(name: string, _oldValue: string | null, newValue: string | null): void {
    if (name === 'layout' && newValue) {
      this.layout = newValue as SideNavLayout;
    }
  }

  set items(list: ReadonlyArray<SideNavItem> | null | undefined) {
    this._items = Array.isArray(list) ? list : [];
    this.render();
  }

  set activePath(path: string | null | undefined) {
    this._activePath = path || '/';
    this.render();
  }

  get layout(): SideNavLayout {
    return this._layout;
  }

  set layout(value: SideNavLayout) {
    const next: SideNavLayout =
      value === 'top-bar' || value === 'rail' || value === 'drawer' || value === 'bottom-bar'
        ? value
        : 'sidebar';
    if (this._layout === next) return;

    this._layout = next;
    this._moreOpen = false;
    this.setAttribute?.('layout', next);

    if (next !== 'drawer' && !this._collapsible && this._menuOpen) {
      this._menuOpen = false;
      this.toggleAttribute?.('menu-open', false);
    }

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
    const attrLayout = this.getAttribute?.('layout');
    if (attrLayout === 'top-bar' || attrLayout === 'rail' || attrLayout === 'drawer' || attrLayout === 'bottom-bar') {
      this._layout = attrLayout;
    }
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

    const useTopBarOverflow = this._layout === 'top-bar' && items.length > TOP_BAR_PRIMARY_LIMIT;
    const primaryItems =
      this._layout === 'bottom-bar'
        ? items.slice(0, TOP_BAR_PRIMARY_LIMIT)
        : useTopBarOverflow
          ? items.slice(0, TOP_BAR_PRIMARY_LIMIT)
          : items;
    const overflowItems = useTopBarOverflow ? items.slice(TOP_BAR_PRIMARY_LIMIT) : [];
    const overflowHasActive = overflowItems.some((item) => item.path === active);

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
          >${MENU_ICON_SVG}<span>Menu</span></button>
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
          <button type="button" class="close-btn" data-nav-close="true" aria-label="Close navigation menu">${CLOSE_ICON_SVG}</button>
        </div>
        <div class="nav-links">
          ${primaryItems.map((item) => renderNavButtonHtml(item, active)).join('')}
          ${
            overflowItems.length > 0
              ? `<div class="more-wrap" data-open="${this._moreOpen ? 'true' : 'false'}">
                  <button type="button" class="more-toggle ${overflowHasActive ? 'active' : ''}" data-more-toggle="true" aria-expanded="${this._moreOpen ? 'true' : 'false'}">
                    <span>More</span>${CHEVRON_DOWN_SVG}
                  </button>
                  <div class="more-panel" role="menu">
                    ${overflowItems.map((item) => renderNavButtonHtml(item, active)).join('')}
                  </div>
                </div>`
              : ''
          }
        </div>
        <div class="actions-slot"><slot name="actions"></slot></div>
      </nav>
    `;

    const navLinks = root.querySelector('.nav-links') as HTMLElement | null;
    this.registerCleanup(
      bindRovingFocusRow(navLinks, 'button[data-path]', {
        orientation: this._layout === 'top-bar' || this._layout === 'bottom-bar' ? 'horizontal' : 'vertical',
      }),
    );

    root.querySelector('[data-nav-toggle]')?.addEventListener('click', () => this.toggleMenu());
    root.querySelector('[data-nav-close]')?.addEventListener('click', () => this.closeMenu());
    root.querySelector('[data-nav-backdrop]')?.addEventListener('click', () => this.closeMenu());
    root.querySelector('[data-more-toggle]')?.addEventListener('click', () => {
      this._moreOpen = !this._moreOpen;
      this.render();
    });

    navLinks?.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape' && this._moreOpen) {
        e.preventDefault?.();
        this._moreOpen = false;
        this.render();
      }
    });

    root.querySelectorAll('button[data-path]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this._menuOpen) this.setUserMenuOpen(false);
        if (this._moreOpen) {
          this._moreOpen = false;
          this.render();
        }
        emitComponentEvent(this, 'sbc-navigate', { path: btn.getAttribute('data-path') });
      });
    });
  }
}
