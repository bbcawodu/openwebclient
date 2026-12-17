/** Golden Wind stylesheet for `<sbc-server-switcher>` with Jellyfin Auth & QuickConnect UI. */
export const SERVER_SWITCHER_STYLES = `
  .box {
    background: var(--sbc-surface, #170d30);
    border: 1px solid var(--sbc-border-strong, rgba(255, 42, 133, 0.42));
    border-radius: var(--sbc-radius-lg, 18px);
    padding: 1.25rem;
    max-width: 680px;
    color: var(--sbc-text, #fff9ec);
    font-family: var(--sbc-font-sans, system-ui, sans-serif);
    display: grid;
    gap: 1rem;
  }
  .section {
    background: var(--sbc-surface-deep, #090414);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.24));
    border-radius: var(--sbc-radius-md, 12px);
    padding: 0.95rem 1rem;
    display: grid;
    gap: 0.65rem;
  }
  h3 { margin: 0; font-size: 0.96rem; color: var(--sbc-primary, #ffd447); }
  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
    background: var(--sbc-surface-alt, #241447);
    padding: 0.62rem 0.8rem;
    border-radius: var(--sbc-radius-sm, 8px);
  }
  .muted { color: var(--sbc-text-muted, #c5a8e6); font-size: 0.8rem; }
  .status {
    font-size: 0.82rem;
    color: var(--sbc-highlight, #00e5ff);
    padding: 0.45rem 0.72rem;
    border-radius: 8px;
    background: rgba(0, 229, 255, 0.08);
    border: 1px solid rgba(0, 229, 255, 0.28);
  }
  .qc-code {
    font: 900 1.85rem/1 ui-monospace, monospace;
    letter-spacing: 0.28em;
    color: var(--sbc-primary, #ffd447);
    padding: 0.55rem 0.9rem;
    border-radius: 10px;
    background: rgba(255, 212, 71, 0.12);
    border: 1px dashed var(--sbc-border-accent, #ffd447);
    text-align: center;
  }
  form, .btn-row { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
  input {
    flex: 1;
    min-width: 170px;
    padding: 0.5rem 0.75rem;
    border-radius: var(--sbc-radius-sm, 8px);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.3));
    background: var(--sbc-surface, #170d30);
    color: var(--sbc-text, #fff9ec);
    font-size: 0.85rem;
  }
  button {
    padding: 0.48rem 0.84rem;
    border-radius: var(--sbc-radius-sm, 8px);
    border: 1px solid var(--sbc-border, rgba(255, 212, 71, 0.32));
    background: var(--sbc-surface-alt, #241447);
    color: var(--sbc-text, #fff9ec);
    font-weight: 800;
    font-size: 0.82rem;
    cursor: pointer;
  }
  button.primary {
    background: var(--sbc-cta-gradient, linear-gradient(110deg, #ffd447, #ff2a85));
    color: var(--sbc-on-primary, #1a0a2e);
    border-color: transparent;
  }
  button.danger { background: var(--sbc-danger, #ff3b5c); color: #fff; border-color: transparent; }
`;
