/** Stylesheet for `<sbc-source-launcher>` — universal local file and network stream launcher. */
export const SOURCE_LAUNCHER_STYLES = `
:host{display:flex;flex-direction:column;gap:1.15rem;font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);color:var(--sbc-text,#f5f7fa)}
.launcher-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:1rem}
.card{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border,rgba(255,255,255,.1));border-radius:var(--sbc-radius-lg,14px);padding:1.1rem 1.15rem;display:flex;flex-direction:column;gap:.8rem}
.card h2{margin:0;font-family:var(--sbc-font-display,system-ui,sans-serif);font-size:1.05rem;font-weight:800;color:var(--sbc-text,#f5f7fa)}
.card p{margin:0;font-size:.84rem;line-height:1.45;color:var(--sbc-text-muted,#8b93a4)}
.dropzone{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.55rem;padding:1.45rem 1rem;border:1px dashed var(--sbc-border-strong,rgba(255,255,255,.22));border-radius:var(--sbc-radius-md,10px);background:var(--sbc-tint-subtle, rgba(255,255,255,.03));text-align:center;cursor:pointer;transition:border-color 140ms ease,background 140ms ease,box-shadow 140ms ease}
.dropzone:hover,.dropzone.drag-over{border-color:var(--sbc-primary,#e50914);background:var(--sbc-tint-subtle, rgba(255,255,255,.07));box-shadow:var(--sbc-focus-glow,0 0 0 2px var(--sbc-border-hover, rgba(255,255,255,.4)))}
.drop-title{font-weight:700;font-size:.94rem;color:var(--sbc-text,#f5f7fa)}
.drop-sub{font-size:.78rem;color:var(--sbc-text-muted,#8b93a4)}
.file-input{display:none}
.row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}
.field{display:flex;flex-direction:column;gap:.3rem}
.field label{font-size:.74rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--sbc-text-secondary,#cbd2dc)}
input[type="text"],select{width:100%;box-sizing:border-box;padding:.52rem .78rem;border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-deep,#08090d);color:var(--sbc-text,#f5f7fa);font-size:.85rem}
input[type="text"]:focus,select:focus{outline:none;border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow,0 0 0 2px var(--sbc-border-hover, rgba(255,255,255,.8)))}
button{padding:.5rem .88rem;border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-alt,#1b1e28);color:var(--sbc-text,#f5f7fa);font-size:.82rem;font-weight:700;cursor:pointer;transition:border-color 140ms ease,box-shadow 140ms ease,transform 140ms ease}
button:hover,button:focus-visible{border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow,0 0 0 2px var(--sbc-border-hover, rgba(255,255,255,.8)));outline:none}
button.primary{background:var(--sbc-cta-gradient,linear-gradient(180deg,#e50914,#c80710));color:var(--sbc-on-primary,#fff);border-color:transparent}
.preset-btn{font-size:.76rem;padding:.38rem .72rem;border-radius:var(--sbc-radius-pill,999px)}
.playlist{display:flex;flex-direction:column;gap:.4rem;max-height:220px;overflow-y:auto}
.track{display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding:.5rem .7rem;border-radius:var(--sbc-radius-sm,6px);background:var(--sbc-surface-deep,#08090d);border:1px solid var(--sbc-border,rgba(255,255,255,.08))}
.track.active{border-color:var(--sbc-primary,#e50914);background:var(--sbc-tint-subtle, rgba(255,255,255,.06))}
.track-btn{flex:1;min-width:0;text-align:start;background:transparent;border:0;padding:0;color:inherit;font-size:.82rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.track-meta{font-size:.72rem;color:var(--sbc-text-muted,#8b93a4);flex-shrink:0}
.status-line{font-size:.8rem;color:var(--sbc-text-secondary,#cbd2dc);padding:.45rem .75rem;border-radius:var(--sbc-radius-sm,6px);background:var(--sbc-tint-subtle, rgba(255,255,255,.04));border:1px solid var(--sbc-border,rgba(255,255,255,.1))}
`;
