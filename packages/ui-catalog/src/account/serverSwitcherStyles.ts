/** Cinema stylesheet for `<sbc-server-switcher>` with Jellyfin Auth & QuickConnect UI. */
export const SERVER_SWITCHER_STYLES = `
.box{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));border-radius:var(--sbc-radius-lg,14px);padding:1.25rem;max-width:680px;color:var(--sbc-text,#f5f7fa);font-family:var(--sbc-font-sans,system-ui,sans-serif);display:grid;gap:1rem}
.section{background:var(--sbc-surface-deep,#08090d);border:1px solid var(--sbc-border,rgba(255,255,255,.08));border-radius:var(--sbc-radius-md,10px);padding:.95rem 1rem;display:grid;gap:.65rem}
h3{margin:0;font-size:.96rem;color:var(--sbc-text,#f5f7fa)}
.row{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem;background:var(--sbc-surface-alt,#1b1e28);padding:.62rem .8rem;border-radius:var(--sbc-radius-sm,6px)}
.muted{color:var(--sbc-text-muted,#8b93a4);font-size:.8rem}
.status{font-size:.82rem;color:var(--sbc-text-secondary,#cbd2dc);padding:.45rem .72rem;border-radius:8px;background:var(--sbc-tint-subtle, rgba(255,255,255,.04));border:1px solid var(--sbc-border,rgba(255,255,255,.12))}
.qc-code{font:900 1.85rem/1 ui-monospace,monospace;letter-spacing:.28em;color:var(--sbc-primary,#e50914);padding:.55rem .9rem;border-radius:10px;background:var(--sbc-tint-subtle, rgba(255,255,255,.05));border:1px dashed var(--sbc-border-strong,rgba(255,255,255,.22));text-align:center}
form,.btn-row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}
input{flex:1;min-width:170px;padding:.5rem .75rem;border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface,#14161d);color:var(--sbc-text,#f5f7fa);font-size:.85rem}
button{padding:.48rem .84rem;border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-alt,#1b1e28);color:var(--sbc-text,#f5f7fa);font-weight:700;font-size:.82rem;cursor:pointer}
button.primary{background:var(--sbc-cta-gradient,linear-gradient(180deg,#e50914,#c80710));color:var(--sbc-on-primary,#fff);border-color:transparent}
button.danger{background:var(--sbc-danger,#e50914);color:#fff;border-color:transparent}
`;
