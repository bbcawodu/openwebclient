/** Cinema stylesheet for `<sbc-content-details>` with artwork, seasons & episodes. */
export const CONTENT_DETAILS_STYLES = `
.panel{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));border-radius:var(--sbc-radius-lg,14px);overflow:hidden;color:var(--sbc-text,#f5f7fa);font-family:var(--sbc-font-sans,system-ui,sans-serif);box-shadow:var(--sbc-hero-shadow,0 22px 54px rgba(0,0,0,.72))}
.hero-band{position:relative;display:grid;grid-template-columns:auto 1fr;gap:1.25rem;padding:1.45rem;background:linear-gradient(130deg,rgba(14,16,23,.94),rgba(8,9,13,.96));background-size:cover;background-position:center}
.poster{width:140px;aspect-ratio:2/3;border-radius:var(--sbc-radius-md,10px);object-fit:cover;border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-alt,#1b1e28)}
h2{margin:0 0 .35rem;font-family:var(--sbc-font-display,system-ui,sans-serif);font-size:1.55rem;font-weight:800}
.meta{color:var(--sbc-text-secondary,#cbd2dc);font-size:.85rem;font-weight:700;margin-bottom:.65rem}
p{color:var(--sbc-text-secondary,#cbd2dc);margin:0 0 1rem;font-size:.92rem;line-height:1.5}
.actions,.seasons{display:flex;flex-wrap:wrap;gap:.55rem}
.body{padding:1.15rem 1.45rem 1.45rem;display:grid;gap:1rem}
button{padding:.52rem .95rem;border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-alt,#1b1e28);color:var(--sbc-text,#f5f7fa);cursor:pointer;font-weight:700;font-size:.84rem}
button.primary,button.season-active{background:var(--sbc-cta-gradient,linear-gradient(180deg,#e50914,#c80710));color:var(--sbc-on-primary,#fff);border-color:transparent}
button:focus-visible,button:hover{border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow,0 0 0 2px var(--sbc-border-hover, rgba(255,255,255,.8)));outline:none}
.ep-list{list-style:none;padding:0;margin:0;display:grid;gap:.55rem}
.ep-btn{width:100%;text-align:start;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:.75rem;padding:.68rem .9rem;background:var(--sbc-surface-deep,#08090d)}
.ep-num{font:700 .78rem ui-monospace,monospace;color:var(--sbc-text-secondary,#cbd2dc)}
.ep-meta{font-size:.78rem;color:var(--sbc-text-muted,#8b93a4)}
.ep-bar{grid-column:1/-1;height:3px;border-radius:999px;background:var(--sbc-tint-hover, rgba(255,255,255,.12));overflow:hidden}
.ep-bar-fill{height:100%;background:var(--sbc-primary,#e50914)}
@media (max-width:620px){.hero-band{grid-template-columns:1fr}.poster{width:110px}}
`;
