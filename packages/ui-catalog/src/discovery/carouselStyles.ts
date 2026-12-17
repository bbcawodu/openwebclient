/** Cinema-grade borderless artwork rail stylesheet for `<sbc-carousel>`. */
export const CAROUSEL_STYLES = `
:host{display:block;max-width:100%}
section{font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);margin-top:1.5rem;content-visibility:auto}
.row-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:.72rem;gap:.75rem}
h3{margin:0;font-family:var(--sbc-font-display,system-ui,sans-serif);font-size:1.12rem;font-weight:700;color:var(--sbc-text,#f5f7fa);letter-spacing:-.015em}
.row-meta{display:inline-flex;align-items:center;gap:.55rem}
.count{font-size:.74rem;font-weight:600;color:var(--sbc-text-muted,#8b93a4)}
.rail-controls{display:inline-flex;gap:.3rem}
.rail-nav{width:28px;height:28px;border-radius:999px;border:1px solid var(--sbc-border,rgba(255,255,255,.1));background:rgba(255,255,255,.05);color:var(--sbc-text-secondary,#cbd2dc);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background 140ms ease,color 140ms ease,border-color 140ms ease}
.rail-nav:hover,.rail-nav:focus-visible{background:rgba(255,255,255,.14);color:#fff;border-color:rgba(255,255,255,.28);outline:none}
.rail{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(252px,286px);gap:.95rem;overflow-x:auto;scroll-snap-type:x proximity;padding:.35rem .15rem .85rem;scrollbar-width:none}
.rail::-webkit-scrollbar{display:none}
.rail-placeholder{border-radius:var(--sbc-radius-md,10px);background:rgba(255,255,255,.03);border:1px solid var(--sbc-border,rgba(255,255,255,.06))}
.card{scroll-snap-align:start;text-align:start;background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border,rgba(255,255,255,.08));border-radius:var(--sbc-radius-md,10px);padding:0;color:var(--sbc-text,#f5f7fa);cursor:pointer;overflow:hidden;box-shadow:var(--sbc-card-shadow,0 10px 28px rgba(0,0,0,.52));transition:transform var(--sbc-duration-base,220ms) var(--sbc-ease-spring,cubic-bezier(.22,1,.36,1)),border-color 140ms ease,box-shadow var(--sbc-duration-base,220ms) ease}
.card:focus-visible,.card:hover{border-color:var(--sbc-border-accent,rgba(255,255,255,.45));outline:none;transform:translateY(var(--sbc-hover-lift,-4px)) scale(var(--sbc-hover-scale,1.04));box-shadow:var(--sbc-card-hover-shadow,0 20px 44px rgba(0,0,0,.78));z-index:2}
.thumb{position:relative;aspect-ratio:16/9;width:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background-color:#0e1017}
.thumb::after{content:'';position:absolute;inset:auto 0 0 0;height:55%;background:linear-gradient(180deg,transparent,rgba(11,12,16,.82));pointer-events:none}
.thumb-play{position:relative;z-index:1;width:42px;height:42px;border-radius:999px;background:rgba(11,12,16,.68);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.35);color:#fff;display:grid;place-items:center;opacity:0;transform:scale(.9);transition:opacity 160ms ease,transform 160ms cubic-bezier(.22,1,.36,1),background 140ms ease}
.card:hover .thumb-play,.card:focus-visible .thumb-play{opacity:1;transform:scale(1);background:rgba(255,255,255,.94);color:#0b0c10;border-color:transparent}
.dur{position:absolute;z-index:1;inset-inline-end:.55rem;bottom:.5rem;background:rgba(11,12,16,.82);color:#f5f7fa;font-size:.69rem;font-weight:700;padding:.14rem .44rem;border-radius:4px;border:1px solid rgba(255,255,255,.12)}
.dur.live{background:var(--sbc-primary,#e50914);color:#fff;border-color:transparent}
.kind{position:absolute;z-index:1;inset-inline-start:.55rem;top:.5rem;background:rgba(11,12,16,.72);backdrop-filter:blur(6px);color:rgba(245,247,250,.9);font-size:.64rem;font-weight:700;letter-spacing:.08em;padding:.14rem .44rem;border-radius:4px;border:1px solid rgba(255,255,255,.1);text-transform:uppercase}
.progress-track{position:absolute;z-index:2;inset:auto 0 0 0;height:3px;background:rgba(255,255,255,.22)}
.progress-fill{height:100%;background:var(--sbc-primary,#e50914)}
.info{padding:.72rem .85rem .82rem}
.title{font-weight:700;font-size:.9rem;margin-bottom:.22rem;line-height:1.3;color:var(--sbc-text,#f5f7fa);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.meta{font-size:.75rem;color:var(--sbc-text-muted,#8b93a4)}
`;
