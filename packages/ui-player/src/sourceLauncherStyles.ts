/** Stylesheet for `<sbc-source-launcher>` — VLC-style local file and network stream launcher. */
export const SOURCE_LAUNCHER_STYLES = `
  :host {
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
    font-family: var(--sbc-font-sans, system-ui, -apple-system, sans-serif);
    color: var(--sbc-text, #fff9ec);
  }
  .launcher-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 1rem;
  }
  .card {
    background: var(--sbc-surface, #170d30);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.28));
    border-radius: var(--sbc-radius-lg, 18px);
    padding: 1.1rem 1.15rem;
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
  }
  .card h2 {
    margin: 0;
    font-family: var(--sbc-font-display, system-ui, sans-serif);
    font-size: 1.05rem;
    font-weight: 900;
    color: var(--sbc-primary, #ffd447);
  }
  .card p {
    margin: 0;
    font-size: 0.84rem;
    line-height: 1.45;
    color: var(--sbc-text-muted, #c5a8e6);
  }
  .dropzone {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.55rem;
    padding: 1.45rem 1rem;
    border: 2px dashed var(--sbc-border-strong, rgba(255, 42, 133, 0.55));
    border-radius: var(--sbc-radius-md, 14px);
    background: rgba(255, 212, 71, 0.05);
    text-align: center;
    cursor: pointer;
    transition: border-color 140ms ease, background 140ms ease, box-shadow 140ms ease;
  }
  .dropzone:hover,
  .dropzone.drag-over {
    border-color: var(--sbc-primary, #ffd447);
    background: rgba(255, 212, 71, 0.12);
    box-shadow: var(--sbc-focus-glow, 0 0 0 3px rgba(255, 212, 71, 0.32));
  }
  .drop-title { font-weight: 800; font-size: 0.94rem; color: var(--sbc-text, #fff9ec); }
  .drop-sub { font-size: 0.78rem; color: var(--sbc-text-muted, #c5a8e6); }
  .file-input { display: none; }
  .row { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
  .field { display: flex; flex-direction: column; gap: 0.3rem; }
  .field label {
    font-size: 0.74rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--sbc-highlight, #00e5ff);
  }
  input[type="text"],
  select {
    width: 100%;
    box-sizing: border-box;
    padding: 0.52rem 0.78rem;
    border-radius: var(--sbc-radius-sm, 8px);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.3));
    background: var(--sbc-surface-deep, #090414);
    color: var(--sbc-text, #fff9ec);
    font-size: 0.85rem;
  }
  input[type="text"]:focus,
  select:focus {
    outline: none;
    border-color: var(--sbc-primary, #ffd447);
    box-shadow: var(--sbc-focus-glow, 0 0 0 3px rgba(255, 212, 71, 0.35));
  }
  button {
    padding: 0.5rem 0.88rem;
    border-radius: var(--sbc-radius-sm, 8px);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.32));
    background: var(--sbc-surface-alt, #241447);
    color: var(--sbc-text, #fff9ec);
    font-size: 0.82rem;
    font-weight: 800;
    cursor: pointer;
    transition: border-color 140ms ease, box-shadow 140ms ease, transform 140ms ease;
  }
  button:hover,
  button:focus-visible {
    border-color: var(--sbc-primary, #ffd447);
    box-shadow: var(--sbc-focus-glow, 0 0 0 3px rgba(255, 212, 71, 0.42));
    outline: none;
  }
  button.primary {
    background: var(--sbc-cta-gradient, linear-gradient(110deg, #ffd447, #ff2a85));
    color: var(--sbc-on-primary, #1a0a2e);
    border-color: transparent;
  }
  .preset-btn {
    font-size: 0.76rem;
    padding: 0.38rem 0.72rem;
    border-radius: var(--sbc-radius-pill, 999px);
  }
  .playlist {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    max-height: 220px;
    overflow-y: auto;
  }
  .track {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.5rem 0.7rem;
    border-radius: var(--sbc-radius-sm, 8px);
    background: var(--sbc-surface-deep, #090414);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.2));
  }
  .track.active {
    border-color: var(--sbc-primary, #ffd447);
    background: rgba(255, 212, 71, 0.12);
  }
  .track-btn {
    flex: 1;
    min-width: 0;
    text-align: start;
    background: transparent;
    border: 0;
    padding: 0;
    color: inherit;
    font-size: 0.82rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .track-meta {
    font-size: 0.72rem;
    color: var(--sbc-text-muted, #c5a8e6);
    flex-shrink: 0;
  }
  .status-line {
    font-size: 0.8rem;
    color: var(--sbc-highlight, #00e5ff);
    padding: 0.45rem 0.75rem;
    border-radius: var(--sbc-radius-sm, 8px);
    background: rgba(0, 229, 255, 0.08);
    border: 1px solid rgba(0, 229, 255, 0.26);
  }
`;
