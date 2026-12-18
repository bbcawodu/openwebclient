/** Stylesheet for `<sbc-live-tv-guide>` with cinema theming and IPTV M3U playlist controls. */
export const LIVE_TV_GUIDE_STYLES = `
.wrap{display:grid;gap:.9rem;font-family:var(--sbc-font-sans,system-ui,sans-serif);color:var(--sbc-text,#f5f7fa)}
.iptv-bar{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));border-radius:var(--sbc-radius-lg,14px);padding:.95rem 1.05rem;display:grid;gap:.65rem}
.iptv-title,.head{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.55rem}
.iptv-title strong{font-family:var(--sbc-font-display,system-ui,sans-serif);font-size:1rem;color:var(--sbc-text,#f5f7fa)}
.iptv-sub{font-size:.8rem;color:var(--sbc-text-muted,#8b93a4)}
.iptv-form,.preset-row,.ch-meta,.progs{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}
.iptv-form input{flex:1;min-width:220px;padding:.48rem .78rem;border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-deep,#08090d);color:var(--sbc-text,#f5f7fa);font-size:.84rem}
.status{font-size:.78rem;color:var(--sbc-text-secondary,#cbd2dc)}
.row{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border,rgba(255,255,255,.08));border-radius:var(--sbc-radius-md,10px);padding:.85rem 1rem;display:grid;gap:.55rem}
.live-pill{font-size:.68rem;font-weight:900;letter-spacing:.06em;padding:.16rem .5rem;border-radius:var(--sbc-radius-pill,999px);background:var(--sbc-danger,#e50914);color:#fff}
.tag-pill{font-size:.7rem;font-weight:700;padding:.16rem .52rem;border-radius:var(--sbc-radius-pill,999px);background:var(--sbc-tint-subtle, rgba(255,255,255,.06));border:1px solid var(--sbc-border,rgba(255,255,255,.12));color:var(--sbc-text-secondary,#cbd2dc)}
.prog{background:var(--sbc-surface-alt,#1b1e28);border:1px solid var(--sbc-border,rgba(255,255,255,.08));border-radius:8px;padding:.42rem .68rem;font-size:.81rem;display:flex;gap:.5rem;align-items:center}
button{padding:.42rem .78rem;border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-alt,#1b1e28);color:var(--sbc-text,#f5f7fa);cursor:pointer;font-weight:700;font-size:.8rem}
button:hover,button:focus-visible{border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow,0 0 0 2px var(--sbc-border-hover, rgba(255,255,255,.8)));outline:none}
button.tune{background:var(--sbc-cta-gradient,linear-gradient(180deg,#e50914,#c80710));color:var(--sbc-on-primary,#fff);border-color:transparent}
.file-input{display:none}
`;
