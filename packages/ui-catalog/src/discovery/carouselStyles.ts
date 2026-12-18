import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

/** Cinema-grade borderless artwork rail stylesheet for `<sbc-carousel>`. */
export const CAROUSEL_STYLES = `${SBC_INTERACTIVE_CSS}
:host{display:block;max-width:100%}
@keyframes livePulse{0%,100%{opacity:1}50%{opacity:.35}}
section{font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);margin-top:1.5rem;content-visibility:auto}
.row-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:.55rem;gap:.75rem}
h3{margin:0;font-family:var(--sbc-font-display,system-ui,sans-serif);font-size:1.12rem;font-weight:700;color:var(--sbc-text,#f5f7fa);letter-spacing:-.015em}
.row-meta{display:inline-flex;align-items:center;gap:.55rem}
.count{font-size:.74rem;font-weight:600;color:var(--sbc-text-muted,#8b93a4);font-variant-numeric:tabular-nums}
.rail-controls{display:inline-flex;gap:.35rem;opacity:.62;transition:opacity 160ms ease}
section:hover .rail-controls,section:focus-within .rail-controls{opacity:1}
.rail-nav{width:36px;height:36px;border-radius:999px;border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-tint-subtle, rgba(255,255,255,.06));color:var(--sbc-text-secondary,#cbd2dc);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background 140ms ease,color 140ms ease,border-color 140ms ease,transform 140ms ease}
.rail-nav:hover,.rail-nav:focus-visible{background:var(--sbc-tint-hover, rgba(255,255,255,.16));color:#fff;border-color:var(--sbc-border-hover, rgba(255,255,255,.32));outline:none}
.rail-nav:active{transform:scale(.92)}
.rail{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(252px,286px);gap:.95rem;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x proximity;scroll-padding-inline:.65rem;padding:.9rem 1.45rem 1.2rem .65rem;margin-inline:-.65rem;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 1.2%,#000 94%,transparent 100%);mask-image:linear-gradient(90deg,transparent 0%,#000 1.2%,#000 94%,transparent 100%)}
.rail::-webkit-scrollbar{display:none}
.rail-placeholder{border-radius:var(--sbc-radius-md,10px);background:var(--sbc-tint-subtle, rgba(255,255,255,.03));border:1px solid var(--sbc-border,rgba(255,255,255,.06))}
.card{position:relative;scroll-snap-align:start;text-align:start;background:#0e1017;border:1px solid var(--sbc-border,rgba(255,255,255,.1));border-radius:var(--sbc-radius-md,10px);padding:0;color:var(--sbc-text,#f5f7fa);cursor:pointer;overflow:hidden;box-shadow:var(--sbc-card-shadow,0 10px 28px rgba(0,0,0,.52));transition:transform var(--sbc-duration-base,220ms) var(--sbc-ease-spring,cubic-bezier(.22,1,.36,1)),border-color 140ms ease,box-shadow var(--sbc-duration-base,220ms) ease}
.card:focus-visible{border-color:var(--sbc-border-accent,rgba(255,255,255,.55));outline:none;transform:translateY(var(--sbc-hover-lift,-4px)) scale(var(--sbc-hover-scale,1.045));box-shadow:var(--sbc-card-hover-shadow,0 22px 48px rgba(0,0,0,.82));z-index:2}
@media (hover:hover){.card:hover{border-color:var(--sbc-border-accent,rgba(255,255,255,.55));transform:translateY(var(--sbc-hover-lift,-4px)) scale(var(--sbc-hover-scale,1.045));box-shadow:var(--sbc-card-hover-shadow,0 22px 48px rgba(0,0,0,.82));z-index:2}}
.card:active{transform:translateY(-1px) scale(.99)}
.thumb{position:relative;aspect-ratio:16/9;width:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background-color:#0e1017}
.thumb::after{content:'';position:absolute;inset:auto 0 0 0;height:68%;background:linear-gradient(180deg,transparent 0%,rgba(11,12,16,.68) 52%,rgba(11,12,16,.96) 100%);pointer-events:none}
.thumb-play{position:relative;z-index:1;margin-bottom:1.4rem;width:42px;height:42px;border-radius:999px;background:rgba(11,12,16,.68);backdrop-filter:blur(8px);border:1px solid var(--sbc-border-hover, rgba(255,255,255,.38));color:#fff;display:grid;place-items:center;opacity:0;transform:scale(.9);transition:opacity 160ms ease,transform 160ms cubic-bezier(.22,1,.36,1),background 140ms ease}
.card:hover .thumb-play,.card:focus-visible .thumb-play{opacity:1;transform:scale(1);background:var(--sbc-track-bg, rgba(255,255,255,.94));color:#0b0c10;border-color:transparent}
.dur{position:absolute;z-index:2;inset-inline-end:.55rem;top:.5rem;background:rgba(11,12,16,.76);backdrop-filter:blur(6px);color:#f5f7fa;font-size:.66rem;font-weight:700;font-variant-numeric:tabular-nums;padding:.14rem .42rem;border-radius:4px;border:1px solid var(--sbc-border, rgba(255,255,255,.12))}
.dur.live{display:inline-flex;align-items:center;gap:.3rem;background:var(--sbc-primary,#e50914);color:#fff;border-color:transparent}
.dur.live::before{content:'';width:6px;height:6px;border-radius:50%;background:#fff;animation:livePulse 1.5s ease-in-out infinite}
.kind{position:absolute;z-index:2;inset-inline-start:.55rem;top:.5rem;background:rgba(11,12,16,.72);backdrop-filter:blur(6px);color:rgba(245,247,250,.92);font-size:.62rem;font-weight:700;letter-spacing:.08em;padding:.14rem .42rem;border-radius:4px;border:1px solid var(--sbc-border, rgba(255,255,255,.1));text-transform:uppercase}
.progress-track{position:absolute;z-index:3;inset:auto 0 0 0;height:3px;background:var(--sbc-track-bg, rgba(255,255,255,.22))}
.progress-fill{height:100%;background:var(--sbc-primary,#e50914)}
.info{position:absolute;z-index:2;inset:auto 0 0 0;padding:.65rem .8rem .7rem;pointer-events:none}
.title{font-weight:700;font-size:.88rem;margin-bottom:.14rem;line-height:1.25;color:#fff;text-shadow:0 1px 10px rgba(0,0,0,.85);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.meta{font-size:.72rem;color:rgba(245,247,250,.76);text-shadow:0 1px 8px rgba(0,0,0,.85)}
@media (prefers-reduced-motion:reduce){.card,.thumb-play,.rail-nav{transition:none}.card:hover,.card:active{transform:none}.dur.live::before{animation:none}}
`;
