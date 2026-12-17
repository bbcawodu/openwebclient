/** Stylesheet for `<sbc-side-nav>` supporting desktop/TV rails and collapsible mobile drawers. */
export const SIDE_NAV_STYLES = `
  :host {
    display: block;
    font-family: var(--sbc-font-sans, system-ui, -apple-system, sans-serif);
  }
  .mobile-bar {
    display: none;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.72rem 1rem;
    background: var(--sbc-surface-glass, rgba(23, 13, 48, 0.92));
    backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.28));
  }
  .mobile-start {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    min-width: 0;
  }
  .menu-btn,
  .close-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.42rem;
    padding: 0.45rem 0.78rem;
    border-radius: var(--sbc-radius-md, 12px);
    border: 1px solid var(--sbc-border-accent, rgba(255, 212, 71, 0.45));
    background: var(--sbc-surface-alt, #241447);
    color: var(--sbc-text, #fff9ec);
    font-size: 0.86rem;
    font-weight: 800;
    cursor: pointer;
    flex-shrink: 0;
    transition: border-color 140ms ease, box-shadow 140ms ease, background 140ms ease;
  }
  .menu-btn:hover,
  .menu-btn:focus-visible,
  .close-btn:hover,
  .close-btn:focus-visible {
    border-color: var(--sbc-primary, #ffd447);
    box-shadow: var(--sbc-focus-glow, 0 0 0 3px rgba(255, 212, 71, 0.45));
    outline: none;
  }
  .close-btn {
    display: none;
    margin-inline-start: auto;
    padding: 0.34rem 0.62rem;
    font-size: 0.84rem;
  }
  .mobile-active-pill {
    font-size: 0.76rem;
    font-weight: 800;
    color: var(--sbc-primary, #ffd447);
    background: rgba(255, 212, 71, 0.12);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.28));
    border-radius: var(--sbc-radius-pill, 999px);
    padding: 0.25rem 0.65rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 150px;
  }
  .drawer-backdrop {
    display: none;
    z-index: 9990;
    background: rgba(6, 3, 16, 0.68);
    backdrop-filter: blur(4px);
  }
  nav {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    background: var(--sbc-surface-glass, rgba(23, 13, 48, 0.92));
    backdrop-filter: blur(12px);
    padding: 1.2rem 0.8rem;
    border-inline-end: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.26));
    min-width: 205px;
    height: 100%;
    box-sizing: border-box;
  }
  .brand {
    padding: 0.4rem 0.7rem 1rem;
    margin-bottom: 0.35rem;
    border-bottom: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.22));
    display: flex;
    align-items: center;
    gap: 0.65rem;
  }
  .emblem {
    width: 30px;
    height: 30px;
    border-radius: 10px;
    background: var(--sbc-brand-badge-gradient, linear-gradient(135deg, #ffd447, #ff2a85, #00e5ff));
    color: var(--sbc-on-primary, #1a0a2e);
    font-size: 0.95rem;
    font-weight: 900;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    box-shadow: 0 6px 18px rgba(255, 42, 133, 0.35);
  }
  .brand-copy { display: flex; flex-direction: column; min-width: 0; }
  .brand-name {
    font-family: var(--sbc-font-display, system-ui, sans-serif);
    font-size: 1.06rem;
    font-weight: 900;
    letter-spacing: -0.02em;
    color: var(--sbc-text, #fff9ec);
    line-height: 1.15;
  }
  .brand-sub {
    font-size: 0.66rem;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--sbc-primary, #ffd447);
    margin-top: 0.12rem;
  }
  nav button[data-path] {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.68rem;
    text-align: start;
    padding: 0.72rem 0.9rem;
    border-radius: var(--sbc-radius-md, 14px);
    background: transparent;
    color: var(--sbc-text-secondary, #f3d9ff);
    border: 2px solid transparent;
    cursor: pointer;
    font-weight: 600;
    font-size: 0.92rem;
    transition: transform var(--sbc-duration-fast, 140ms) var(--sbc-ease-spring, ease),
      background var(--sbc-duration-fast, 140ms) ease, color var(--sbc-duration-fast, 140ms) ease,
      border-color var(--sbc-duration-fast, 140ms) ease;
  }
  nav button[data-path] .ico { width: 1.2rem; text-align: center; opacity: 0.92; }
  nav button[data-path].active {
    background: linear-gradient(95deg, rgba(255, 212, 71, 0.2), rgba(255, 42, 133, 0.2));
    color: var(--sbc-text, #fff9ec);
    font-weight: 800;
    border-color: var(--sbc-border-accent, #ffd447);
    box-shadow: 0 8px 22px rgba(255, 42, 133, 0.22);
  }
  nav button[data-path].active::before {
    content: '';
    position: absolute;
    inset-inline-start: 4px;
    top: 22%;
    bottom: 22%;
    width: 3px;
    border-radius: 999px;
    background: var(--sbc-primary, #ffd447);
  }
  nav button[data-path]:hover {
    background: var(--sbc-surface-alt, #241447);
    color: var(--sbc-text, #fff9ec);
    transform: translateX(3px);
  }
  nav button[data-path]:focus-visible {
    outline: none;
    border-color: var(--sbc-border-accent, #ffd447);
    box-shadow: var(--sbc-focus-glow, 0 0 0 3px rgba(255, 212, 71, 0.5));
  }

  :host([collapsible]) .mobile-bar { display: flex; }
  :host([collapsible]) nav { display: none; }
  :host([collapsible][menu-open]) .drawer-backdrop {
    display: block;
    position: absolute;
    inset: 0;
  }
  :host([collapsible][menu-open]) nav {
    display: flex;
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    z-index: 9991;
    width: min(285px, 84%);
    max-width: 100%;
    overflow-y: auto;
    background: var(--sbc-surface-deep, #0d0720);
    box-shadow: 18px 0 48px rgba(4, 1, 14, 0.82);
  }
  :host([collapsible][menu-open]) .close-btn { display: inline-flex; }

  @media (max-width: 780px) {
    .mobile-bar { display: flex; }
    nav { display: none; }
    :host([menu-open]) .drawer-backdrop {
      display: block;
      position: fixed;
      inset: 0;
    }
    :host([menu-open]) nav {
      display: flex;
      position: fixed;
      inset-block: 0;
      inset-inline-start: 0;
      z-index: 9991;
      width: min(290px, 84vw);
      max-width: 100%;
      overflow-y: auto;
      background: var(--sbc-surface-deep, #0d0720);
      box-shadow: 18px 0 48px rgba(4, 1, 14, 0.82);
    }
    :host([menu-open]) .close-btn { display: inline-flex; }
  }
`;
