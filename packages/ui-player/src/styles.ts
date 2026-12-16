export const PLAYER_STYLES = `
  .stage {
    background: var(--sbc-surface, #170d30); border: 1px solid var(--sbc-border-strong, rgba(255,42,133,0.45));
    border-radius: var(--sbc-radius-lg, 20px); padding: 1.15rem; color: var(--sbc-text, #fff9ec);
    font-family: var(--sbc-font-sans, system-ui, sans-serif);
    box-shadow: var(--sbc-hero-shadow, 0 24px 56px rgba(8,2,24,0.75));
  }
  .topbar { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 0.75rem; }
  .pill {
    font-size: 0.74rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;
    padding: 0.24rem 0.65rem; border-radius: var(--sbc-radius-pill, 999px);
    background: var(--sbc-surface-alt, #241447); color: var(--sbc-primary, #ffd447);
    border: 1px solid var(--sbc-border, rgba(255,212,71,0.32));
  }
  .pill.live { background: var(--sbc-danger, #ff3b5c); color: #ffffff; border-color: transparent; }
  .viewport {
    position: relative; background: #04020a; border-radius: var(--sbc-radius-md, 14px); min-height: 220px;
    display: flex; align-items: center; justify-content: center; overflow: hidden;
    margin-bottom: 0.75rem; border: 1px solid var(--sbc-border, rgba(255,212,71,0.22));
  }
  video { width: 100%; max-height: 440px; display: block; background: #000; }
  .embed-frame { width: 100%; height: 360px; border: 0; display: none; background: #000; }
  .url-bar { display: flex; gap: 0.5rem; margin-bottom: 0.7rem; }
  .url-bar input {
    flex: 1; min-width: 0; padding: 0.48rem 0.75rem; border-radius: var(--sbc-radius-sm, 8px);
    border: 1px solid var(--sbc-border, rgba(255,212,71,0.28)); background: var(--sbc-surface-deep, #090414);
    color: var(--sbc-text, #fff9ec); font-size: 0.84rem;
  }
  .caption-overlay {
    position: absolute; bottom: 14px; left: 50%; transform: translateX(-50%);
    max-width: 88%; padding: 0.25rem 0.65rem; border-radius: 6px;
    text-align: center; pointer-events: none; white-space: pre-line; display: none;
  }
  .rating-bug {
    position: absolute; top: 14px; inset-inline-start: 14px;
    background: rgba(11, 6, 23, 0.88); border-inline-start: 3px solid var(--sbc-primary, #ffd447);
    color: var(--sbc-text, #fff9ec); padding: 0.35rem 0.65rem; border-radius: 6px;
    font: 800 0.8rem/1.3 var(--sbc-font-sans, system-ui, sans-serif); display: none; pointer-events: none;
  }
  .scrub-preview {
    position: absolute; bottom: 52px; inset-inline-end: 12px; max-width: calc(100% - 24px);
    background: var(--sbc-surface, #170d30); border: 1px solid var(--sbc-primary, #ffd447);
    color: var(--sbc-text, #fff9ec); padding: 0.35rem; border-radius: 8px;
    font: 600 0.74rem var(--sbc-font-mono, ui-monospace, monospace); display: none; text-align: center;
  }
  .scrub-preview img { display: none; width: 160px; height: 90px; object-fit: cover; border-radius: 4px; margin-bottom: 0.25rem; }
  .scrubber-row {
    display: grid; grid-template-columns: auto 1fr auto; gap: 0.65rem;
    align-items: center; margin-bottom: 0.75rem; font: 700 0.78rem var(--sbc-font-mono, ui-monospace, monospace);
    color: var(--sbc-text-muted, #c5a8e6);
  }
  input[type="range"] { width: 100%; accent-color: var(--sbc-primary, #ffd447); cursor: pointer; }
  .controls { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
  button, select {
    padding: 0.46rem 0.82rem; border-radius: var(--sbc-radius-sm, 8px);
    border: 1px solid var(--sbc-border, rgba(255,212,71,0.32));
    background: var(--sbc-surface-alt, #241447); color: var(--sbc-text, #fff9ec);
    cursor: pointer; font-weight: 700; font-size: 0.82rem;
    transition: transform var(--sbc-duration-fast, 140ms) var(--sbc-ease-spring, ease),
      border-color var(--sbc-duration-fast, 140ms) ease, box-shadow var(--sbc-duration-fast, 140ms) ease;
  }
  button:focus-visible, button:hover, select:focus-visible {
    border-color: var(--sbc-border-accent, #ffd447); outline: none;
    box-shadow: var(--sbc-focus-glow, 0 0 0 3px rgba(255,212,71,0.45));
  }
  button:hover { transform: translateY(-1px); }
  button.primary {
    background: var(--sbc-cta-gradient, linear-gradient(110deg, #ffd447, #ff2a85));
    color: var(--sbc-on-primary, #1a0a2e); border-color: transparent;
  }
  .vol-wrap { display: inline-flex; align-items: center; gap: 0.35rem; }
  .vol-wrap input { width: 72px; }
  .banner {
    margin-top: 0.7rem; padding: 0.6rem 0.85rem; border-radius: var(--sbc-radius-sm, 8px);
    background: linear-gradient(95deg, rgba(255, 212, 71, 0.16), rgba(255, 42, 133, 0.18));
    border: 1px solid var(--sbc-border-accent, #ffd447);
    color: var(--sbc-text, #fff9ec); font-size: 0.84rem;
    display: none; justify-content: space-between; align-items: center; gap: 0.5rem;
  }
  .banner.error { background: rgba(255, 59, 92, 0.2); border-color: var(--sbc-danger, #ff3b5c); color: #ffe4e6; }
  .qos { font: 500 0.74rem var(--sbc-font-mono, ui-monospace, monospace); color: var(--sbc-highlight, #00e5ff); margin-top: 0.6rem; }
`;
