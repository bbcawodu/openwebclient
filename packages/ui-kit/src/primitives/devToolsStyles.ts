/** Stylesheet for the production-blended, LRUD-navigable `<sbc-devtools-overlay>` component. */
export const DEVTOOLS_OVERLAY_STYLES = `
  :host { display: inline-flex; align-items: center; }
  .trigger {
    display: inline-flex; align-items: center; gap: 0.42rem;
    padding: 0.42rem 0.78rem; border-radius: var(--sbc-radius-pill, 999px);
    border: 1px solid var(--sbc-border, rgba(255, 255, 255, 0.12));
    background: var(--sbc-surface, rgba(20, 22, 29, 0.86));
    color: var(--sbc-text-secondary, #cbd2dc);
    font-family: var(--sbc-font-sans, system-ui, sans-serif);
    font-size: 0.78rem; font-weight: 600; letter-spacing: 0.01em;
    cursor: pointer; opacity: 0.88;
    transition: opacity 140ms ease, border-color 140ms ease, box-shadow 140ms ease, background 140ms ease;
  }
  .trigger.compact {
    width: 34px; height: 34px; padding: 0; justify-content: center;
    background: rgba(255, 255, 255, 0.06); border-color: rgba(255, 255, 255, 0.1);
  }
  .trigger:hover, .trigger:focus-visible {
    opacity: 1; border-color: var(--sbc-border-accent, #ffffff);
    color: var(--sbc-text, #f5f7fa); background: rgba(255, 255, 255, 0.12);
    box-shadow: var(--sbc-focus-glow, 0 0 0 2px rgba(255, 255, 255, 0.85));
    outline: none;
  }
  .trigger-dot {
    width: 7px; height: 7px; border-radius: 50%;
    background: var(--sbc-primary, #ffd447);
    box-shadow: 0 0 8px var(--sbc-primary, #ffd447);
  }
  .kbd {
    font-size: 0.68rem; padding: 0.08rem 0.34rem; border-radius: 4px;
    background: rgba(255, 255, 255, 0.07); color: var(--sbc-text-muted, #c5a8e6);
  }
  .backdrop {
    position: fixed; inset: 0; z-index: 9998;
    background: rgba(6, 3, 16, 0.62); backdrop-filter: blur(4px);
  }
  .drawer {
    position: fixed; inset-block: 0; inset-inline-end: 0; z-index: 9999;
    width: min(400px, 94vw); overflow-y: auto;
    background: var(--sbc-surface-deep, #0d0720);
    border-inline-start: 1px solid var(--sbc-border-accent, rgba(255, 212, 71, 0.4));
    box-shadow: -18px 0 48px rgba(4, 1, 14, 0.78);
    padding: 1.1rem 1.15rem 1.5rem;
    display: flex; flex-direction: column; gap: 1rem;
    color: var(--sbc-text, #fff9ec);
    font-family: var(--sbc-font-sans, system-ui, sans-serif); font-size: 0.82rem;
  }
  .drawer-head {
    display: flex; justify-content: space-between; align-items: center; gap: 0.6rem;
    padding-bottom: 0.75rem; border-bottom: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.24));
  }
  .drawer-title { font-size: 0.96rem; font-weight: 900; color: var(--sbc-primary, #ffd447); margin: 0; }
  .drawer-sub { font-size: 0.74rem; color: var(--sbc-text-muted, #c5a8e6); margin-top: 0.15rem; }
  .sec { display: flex; flex-direction: column; gap: 0.45rem; }
  .sec-label {
    font-size: 0.72rem; font-weight: 800; text-transform: uppercase;
    letter-spacing: 0.06em; color: var(--sbc-highlight, #00e5ff);
  }
  .pill-grid { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .pill, .close-btn, .flag-btn {
    padding: 0.42rem 0.68rem; border-radius: var(--sbc-radius-sm, 8px);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.26));
    background: var(--sbc-surface, #170d30); color: var(--sbc-text, #fff9ec);
    font-size: 0.77rem; font-weight: 700; cursor: pointer;
    transition: border-color 130ms ease, background 130ms ease, box-shadow 130ms ease;
  }
  .pill[aria-checked="true"] {
    background: var(--sbc-primary-gradient, linear-gradient(135deg, #ffd447, #ff2a85));
    color: #160926; border-color: transparent;
  }
  .pill:hover, .pill:focus-visible, .close-btn:hover, .close-btn:focus-visible, .flag-btn:hover, .flag-btn:focus-visible {
    border-color: var(--sbc-border-accent, #ffd447);
    box-shadow: var(--sbc-focus-glow, 0 0 0 3px rgba(255, 212, 71, 0.45));
    outline: none;
  }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
  .meta-box {
    background: rgba(255, 255, 255, 0.04); border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.18));
    border-radius: 8px; padding: 0.6rem 0.75rem; font-size: 0.74rem; line-height: 1.45;
  }
  pre {
    margin: 0.35rem 0 0; padding: 0.55rem; border-radius: 6px;
    background: rgba(0, 0, 0, 0.38); color: var(--sbc-highlight, #00e5ff);
    font-family: ui-monospace, monospace; font-size: 0.71rem; white-space: pre-wrap; overflow-x: auto;
  }
`;
