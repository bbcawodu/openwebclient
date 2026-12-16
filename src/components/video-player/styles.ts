export const PLAYER_STYLES = `
  .stage {
    background: #020617; border: 1px solid #334155; border-radius: 10px;
    padding: 1rem; color: #f8fafc; font-family: system-ui, sans-serif;
  }
  .topbar { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 0.7rem; }
  .pill {
    font-size: 0.74rem; font-weight: 700; padding: 0.2rem 0.55rem; border-radius: 999px;
    background: #1e293b; color: #fff;
  }
  .pill.live { background: #dc2626; }
  .viewport {
    position: relative; background: #000; border-radius: 8px; min-height: 220px;
    display: flex; align-items: center; justify-content: center; overflow: hidden;
    margin-bottom: 0.65rem;
  }
  video { width: 100%; max-height: 420px; display: block; background: #000; }
  .embed-frame { width: 100%; height: 360px; border: 0; display: none; background: #000; }
  .url-bar { display: flex; gap: 0.45rem; margin-bottom: 0.6rem; }
  .url-bar input {
    flex: 1; min-width: 0; padding: 0.4rem 0.65rem; border-radius: 6px;
    border: 1px solid #334155; background: #0f172a; color: #f8fafc; font-size: 0.82rem;
  }
  .caption-overlay {
    position: absolute; bottom: 14px; left: 50%; transform: translateX(-50%);
    max-width: 88%; padding: 0.25rem 0.65rem; border-radius: 4px;
    text-align: center; pointer-events: none; white-space: pre-line; display: none;
  }
  .rating-bug {
    position: absolute; top: 14px; inset-inline-start: 14px;
    background: rgba(2, 6, 23, 0.85); border-inline-start: 3px solid #38bdf8;
    color: #f8fafc; padding: 0.35rem 0.65rem; border-radius: 4px;
    font: 700 0.8rem/1.3 system-ui, sans-serif; display: none; pointer-events: none;
  }
  .scrub-preview {
    position: absolute; bottom: 52px; inset-inline-end: 12px; max-width: calc(100% - 24px);
    background: rgba(15, 23, 42, 0.94); border: 1px solid #38bdf8;
    color: #e2e8f0; padding: 0.3rem; border-radius: 6px;
    font: 600 0.74rem ui-monospace, monospace; display: none; text-align: center;
  }
  .scrub-preview img { display: none; width: 160px; height: 90px; object-fit: cover; border-radius: 4px; margin-bottom: 0.25rem; }
  .scrubber-row {
    display: grid; grid-template-columns: auto 1fr auto; gap: 0.65rem;
    align-items: center; margin-bottom: 0.65rem; font: 600 0.78rem ui-monospace, monospace;
    color: #94a3b8;
  }
  input[type="range"] { width: 100%; accent-color: #38bdf8; cursor: pointer; }
  .controls { display: flex; gap: 0.45rem; flex-wrap: wrap; align-items: center; }
  button, select {
    padding: 0.4rem 0.7rem; border-radius: 6px; border: 1px solid #475569;
    background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600; font-size: 0.82rem;
  }
  button:focus-visible, button:hover, select:focus-visible { border-color: #38bdf8; outline: none; }
  button.primary { background: #2563eb; border-color: #3b82f6; }
  .vol-wrap { display: inline-flex; align-items: center; gap: 0.35rem; }
  .vol-wrap input { width: 72px; }
  .banner {
    margin-top: 0.65rem; padding: 0.55rem 0.75rem; border-radius: 6px;
    background: #1e3a8a; color: #dbeafe; font-size: 0.84rem;
    display: none; justify-content: space-between; align-items: center; gap: 0.5rem;
  }
  .banner.error { background: #7f1d1d; color: #fee2e2; }
  .qos { font: 500 0.74rem ui-monospace, monospace; color: #94a3b8; margin-top: 0.55rem; }
`;
