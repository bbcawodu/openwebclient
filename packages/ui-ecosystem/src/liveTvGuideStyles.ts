/** Stylesheet for `<sbc-live-tv-guide>` with Golden Wind theming and IPTV M3U playlist controls. */
export const LIVE_TV_GUIDE_STYLES = `
  .wrap {
    display: grid;
    gap: 0.9rem;
    font-family: var(--sbc-font-sans, system-ui, sans-serif);
    color: var(--sbc-text, #fff9ec);
  }
  .iptv-bar {
    background: var(--sbc-surface, #170d30);
    border: 1px solid var(--sbc-border-strong, rgba(255, 42, 133, 0.45));
    border-radius: var(--sbc-radius-lg, 16px);
    padding: 0.95rem 1.05rem;
    display: grid;
    gap: 0.65rem;
  }
  .iptv-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .iptv-title strong {
    font-family: var(--sbc-font-display, system-ui, sans-serif);
    font-size: 1rem;
    color: var(--sbc-primary, #ffd447);
  }
  .iptv-sub { font-size: 0.8rem; color: var(--sbc-text-muted, #c5a8e6); }
  .iptv-form { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .iptv-form input {
    flex: 1;
    min-width: 220px;
    padding: 0.48rem 0.78rem;
    border-radius: var(--sbc-radius-sm, 8px);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.3));
    background: var(--sbc-surface-deep, #090414);
    color: var(--sbc-text, #fff9ec);
    font-size: 0.84rem;
  }
  .preset-row { display: flex; flex-wrap: wrap; gap: 0.42rem; align-items: center; }
  .status { font-size: 0.78rem; color: var(--sbc-highlight, #00e5ff); }
  .row {
    background: var(--sbc-surface, #170d30);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.26));
    border-radius: var(--sbc-radius-md, 14px);
    padding: 0.85rem 1rem;
    display: grid;
    gap: 0.55rem;
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.6rem;
  }
  .ch-meta { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }
  .live-pill {
    font-size: 0.68rem;
    font-weight: 900;
    letter-spacing: 0.06em;
    padding: 0.16rem 0.5rem;
    border-radius: var(--sbc-radius-pill, 999px);
    background: var(--sbc-danger, #ff3b5c);
    color: #ffffff;
  }
  .tag-pill {
    font-size: 0.7rem;
    font-weight: 700;
    padding: 0.16rem 0.52rem;
    border-radius: var(--sbc-radius-pill, 999px);
    background: rgba(0, 229, 255, 0.12);
    border: 1px solid rgba(0, 229, 255, 0.3);
    color: var(--sbc-highlight, #00e5ff);
  }
  .progs { display: flex; gap: 0.5rem; flex-wrap: wrap; }
  .prog {
    background: var(--sbc-surface-alt, #241447);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.22));
    border-radius: 8px;
    padding: 0.42rem 0.68rem;
    font-size: 0.81rem;
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }
  button {
    padding: 0.42rem 0.78rem;
    border-radius: var(--sbc-radius-sm, 8px);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.32));
    background: var(--sbc-surface-alt, #241447);
    color: var(--sbc-text, #fff9ec);
    cursor: pointer;
    font-weight: 800;
    font-size: 0.8rem;
  }
  button:hover,
  button:focus-visible {
    border-color: var(--sbc-primary, #ffd447);
    box-shadow: var(--sbc-focus-glow, 0 0 0 3px rgba(255, 212, 71, 0.4));
    outline: none;
  }
  button.tune {
    background: var(--sbc-cta-gradient, linear-gradient(110deg, #ffd447, #ff2a85));
    color: var(--sbc-on-primary, #1a0a2e);
    border-color: transparent;
  }
  .file-input { display: none; }
`;
