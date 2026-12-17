/** Golden Wind themed stylesheet for `<sbc-content-details>` with artwork, seasons & episodes. */
export const CONTENT_DETAILS_STYLES = `
  .panel {
    background: var(--sbc-surface, #170d30);
    border: 1px solid var(--sbc-border-strong, rgba(255, 42, 133, 0.42));
    border-radius: var(--sbc-radius-lg, 18px);
    overflow: hidden;
    color: var(--sbc-text, #fff9ec);
    font-family: var(--sbc-font-sans, system-ui, sans-serif);
    box-shadow: var(--sbc-hero-shadow, 0 22px 54px rgba(8, 2, 24, 0.72));
  }
  .hero-band {
    position: relative;
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 1.25rem;
    padding: 1.45rem;
    background: linear-gradient(130deg, rgba(23, 13, 48, 0.94), rgba(14, 7, 32, 0.96));
    background-size: cover;
    background-position: center;
  }
  .poster {
    width: 140px;
    aspect-ratio: 2 / 3;
    border-radius: var(--sbc-radius-md, 12px);
    object-fit: cover;
    border: 1px solid var(--sbc-border-accent, rgba(255, 212, 71, 0.5));
    background: var(--sbc-surface-alt, #241447);
  }
  h2 {
    margin: 0 0 0.35rem;
    font-family: var(--sbc-font-display, system-ui, sans-serif);
    font-size: 1.55rem;
    font-weight: 900;
  }
  .meta { color: var(--sbc-primary, #ffd447); font-size: 0.85rem; font-weight: 800; margin-bottom: 0.65rem; }
  p { color: var(--sbc-text-secondary, #f3d9ff); margin: 0 0 1rem; font-size: 0.92rem; line-height: 1.5; }
  .actions, .seasons { display: flex; flex-wrap: wrap; gap: 0.55rem; }
  .body { padding: 1.15rem 1.45rem 1.45rem; display: grid; gap: 1rem; }
  button {
    padding: 0.52rem 0.95rem;
    border-radius: var(--sbc-radius-sm, 10px);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.32));
    background: var(--sbc-surface-alt, #241447);
    color: var(--sbc-text, #fff9ec);
    cursor: pointer;
    font-weight: 800;
    font-size: 0.84rem;
  }
  button.primary, button.season-active {
    background: var(--sbc-cta-gradient, linear-gradient(110deg, #ffd447, #ff2a85));
    color: var(--sbc-on-primary, #1a0a2e);
    border-color: transparent;
  }
  button:focus-visible, button:hover {
    border-color: var(--sbc-primary, #ffd447);
    box-shadow: var(--sbc-focus-glow, 0 0 0 3px rgba(255, 212, 71, 0.42));
    outline: none;
  }
  .ep-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.55rem; }
  .ep-btn {
    width: 100%;
    text-align: start;
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 0.75rem;
    padding: 0.68rem 0.9rem;
    background: var(--sbc-surface-deep, #090414);
  }
  .ep-num { font: 800 0.78rem ui-monospace, monospace; color: var(--sbc-highlight, #00e5ff); }
  .ep-meta { font-size: 0.78rem; color: var(--sbc-text-muted, #c5a8e6); }
  .ep-bar { grid-column: 1 / -1; height: 3px; border-radius: 999px; background: rgba(255, 255, 255, 0.12); overflow: hidden; }
  .ep-bar-fill { height: 100%; background: var(--sbc-primary, #ffd447); }
  @media (max-width: 620px) { .hero-band { grid-template-columns: 1fr; } .poster { width: 110px; } }
`;
