/** Stylesheet for `<sbc-side-nav>` supporting desktop top bars, TV icon rails, sidebars, and mobile drawers. */
export const SIDE_NAV_STYLES = `
:host{display:block;font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);position:relative;z-index:40}
.mobile-bar{display:none;align-items:center;justify-content:space-between;gap:.75rem;padding:.65rem 1rem;background:var(--sbc-surface-glass,rgba(11,12,16,.86));backdrop-filter:blur(18px) saturate(140%);border-bottom:1px solid var(--sbc-border,rgba(255,255,255,.08))}
.mobile-start{display:flex;align-items:center;gap:.65rem;min-width:0}
.menu-btn,.close-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;padding:.42rem .68rem;border-radius:var(--sbc-radius-sm,8px);border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-tint-subtle, rgba(255,255,255,.06));color:var(--sbc-text,#f5f7fa);font-size:.84rem;font-weight:600;cursor:pointer;flex-shrink:0;transition:border-color 140ms ease,background 140ms ease}
.menu-btn:hover,.menu-btn:focus-visible,.close-btn:hover,.close-btn:focus-visible{border-color:var(--sbc-border-accent,#fff);background:var(--sbc-tint-hover, rgba(255,255,255,.12));outline:none}
.close-btn{display:none;margin-inline-start:auto;padding:.34rem}
.mobile-active-pill{font-size:.75rem;font-weight:600;color:var(--sbc-text-secondary,#cbd2dc);background:var(--sbc-tint-subtle, rgba(255,255,255,.06));border:1px solid var(--sbc-border,rgba(255,255,255,.1));border-radius:var(--sbc-radius-pill,999px);padding:.22rem .65rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}
.drawer-backdrop{display:none;z-index:9990;background:rgba(4,5,9,.72);backdrop-filter:blur(6px)}
nav{position:relative;display:flex;flex-direction:column;gap:.22rem;background:transparent;padding:1.1rem .75rem;border-inline-end:1px solid var(--sbc-border,rgba(255,255,255,.08));min-width:208px;height:100%;box-sizing:border-box}
nav::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background:var(--sbc-surface-glass,rgba(11,12,16,.92));backdrop-filter:blur(18px) saturate(140%)}
.brand{padding:.35rem .55rem .9rem;margin-bottom:.35rem;border-bottom:1px solid var(--sbc-border,rgba(255,255,255,.08));display:flex;align-items:center;gap:.62rem;flex-shrink:0}
.emblem{width:28px;height:28px;border-radius:7px;background:var(--sbc-brand-badge-gradient,linear-gradient(135deg,#e50914,#b91c1c));color:var(--sbc-on-primary,#fff);font-size:.72rem;font-weight:900;letter-spacing:.04em;display:grid;place-items:center;flex-shrink:0}
.brand-copy{display:flex;flex-direction:column;min-width:0}
.brand-name{font-family:var(--sbc-font-display,system-ui,sans-serif);font-size:1rem;font-weight:800;letter-spacing:-.02em;color:var(--sbc-text,#f5f7fa);line-height:1.15;white-space:nowrap}
.brand-sub{font-size:.62rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--sbc-text-muted,#8b93a4);margin-top:.1rem;white-space:nowrap}
.nav-links{display:flex;flex-direction:column;gap:.2rem;min-width:0}
nav button[data-path],.more-toggle{position:relative;display:inline-flex;align-items:center;gap:.62rem;text-align:start;padding:.6rem .78rem;border-radius:var(--sbc-radius-sm,8px);background:transparent;color:var(--sbc-text-secondary,#cbd2dc);border:1px solid transparent;cursor:pointer;font-family:inherit;font-weight:500;font-size:.88rem;white-space:nowrap;transition:background 140ms ease,color 140ms ease,border-color 140ms ease}
nav button[data-path] .ico{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;opacity:.82}
nav button[data-path].active{background:var(--sbc-surface-hover,rgba(255,255,255,.1));color:var(--sbc-text,#f5f7fa);font-weight:700;border-color:var(--sbc-border-strong,rgba(255,255,255,.14))}
nav button[data-path].active .ico{opacity:1;color:var(--sbc-primary,#e50914)}
nav button[data-path]:hover,.more-toggle:hover{background:var(--sbc-surface-hover,rgba(255,255,255,.06));color:var(--sbc-text,#f5f7fa)}
nav button[data-path]:active,.more-toggle:active,.menu-btn:active,.close-btn:active{transform:scale(.975)}
nav button[data-path]:focus-visible,.more-toggle:focus-visible{outline:none;border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow,0 0 0 2px var(--sbc-border-hover, rgba(255,255,255,.85)))}
.more-wrap{position:relative;display:none}
.more-panel{display:none;position:absolute;top:calc(100% + 8px);inset-inline-start:0;min-width:210px;padding:.42rem;border-radius:12px;background:var(--sbc-surface,rgba(16,18,25,.96));border:1px solid var(--sbc-border-strong,rgba(255,255,255,.12));box-shadow:0 22px 48px rgba(0,0,0,.35);backdrop-filter:blur(18px);flex-direction:column;gap:.18rem;z-index:60}
.more-wrap[data-open="true"] .more-panel{display:flex}
.actions-slot{display:none;align-items:center;gap:.55rem;margin-inline-start:auto;flex-shrink:0}
:host([layout="top-bar"]){position:sticky;top:0;z-index:50;width:100%}
:host([layout="top-bar"]) nav{flex-direction:row;align-items:center;gap:1rem;height:62px;min-width:0;width:100%;padding:0 2rem;border-inline-end:none;border-bottom:1px solid var(--sbc-border,rgba(255,255,255,.08));background:var(--sbc-surface-glass,linear-gradient(180deg,rgba(11,12,16,.92) 0%,rgba(11,12,16,.74) 100%))}
:host([layout="top-bar"]) .brand{padding:0;margin:0 .5rem 0 0;border-bottom:none}
:host([layout="top-bar"]) .brand-sub{display:none}
:host([layout="top-bar"]) .nav-links{flex-direction:row;align-items:center;gap:.18rem}
:host([layout="top-bar"]) .nav-links>button[data-path]{padding:.46rem .72rem;border-radius:999px;font-size:.86rem}
:host([layout="top-bar"]) .nav-links>button[data-path] .ico{display:none}
:host([layout="top-bar"]) .nav-links>button[data-path].active{background:var(--sbc-surface-hover,rgba(255,255,255,.12));border-color:var(--sbc-border-strong,rgba(255,255,255,.16))}
:host([layout="top-bar"]) .more-wrap{display:inline-flex}
:host([layout="top-bar"]) .actions-slot{display:inline-flex}
:host([layout="rail"]){width:72px;flex-shrink:0}
:host([layout="rail"]) nav{position:sticky;top:0;height:100vh;height:100dvh;width:72px;min-width:72px;padding:1.1rem .65rem;overflow:hidden;transition:width 180ms cubic-bezier(.22,1,.36,1),box-shadow 180ms ease}
:host([layout="rail"]) nav:hover,:host([layout="rail"]) nav:focus-within{width:236px;box-shadow:18px 0 48px rgba(0,0,0,.72)}
:host([layout="rail"]) .brand-copy,:host([layout="rail"]) nav button[data-path] .lbl{opacity:0;transition:opacity 140ms ease}
:host([layout="rail"]) nav:hover .brand-copy,:host([layout="rail"]) nav:focus-within .brand-copy,:host([layout="rail"]) nav:hover button[data-path] .lbl,:host([layout="rail"]) nav:focus-within button[data-path] .lbl{opacity:1}
:host([layout="rail"]) nav button[data-path]{justify-content:flex-start;padding:.68rem .8rem}
:host([collapsible]) .mobile-bar,:host([layout="drawer"]) .mobile-bar{display:flex}
:host([collapsible]) nav,:host([layout="drawer"]) nav{display:none}
:host([collapsible][menu-open]) .drawer-backdrop,:host([layout="drawer"][menu-open]) .drawer-backdrop{display:block;position:absolute;inset:0}
:host([collapsible][menu-open]) nav,:host([layout="drawer"][menu-open]) nav{display:flex;position:absolute;inset-block:0;inset-inline-start:0;z-index:9991;width:min(285px,84%);max-width:100%;overflow-y:auto;overscroll-behavior:contain;background:var(--sbc-surface-deep,#08090d);box-shadow:18px 0 48px rgba(0,0,0,.82)}
:host([collapsible][menu-open]) .close-btn,:host([layout="drawer"][menu-open]) .close-btn{display:inline-flex}
:host([layout="bottom-bar"]){position:fixed;inset-inline:0;bottom:0;z-index:50;width:100%}
:host([layout="bottom-bar"]) .mobile-bar,:host([layout="bottom-bar"]) .brand,:host([layout="bottom-bar"]) .actions-slot,:host([layout="bottom-bar"]) .more-wrap{display:none}
:host([layout="bottom-bar"]) nav{display:flex;flex-direction:row;align-items:center;justify-content:space-around;width:100%;min-width:0;height:auto;min-height:60px;padding:.34rem .4rem calc(.34rem + env(safe-area-inset-bottom,0px));border-inline-end:none;border-top:1px solid var(--sbc-border,rgba(255,255,255,.12))}
:host([layout="bottom-bar"]) .nav-links{flex-direction:row;align-items:center;justify-content:space-around;width:100%;gap:.18rem}
:host([layout="bottom-bar"]) .nav-links>button[data-path]{flex:1;min-width:0;min-height:var(--sbc-min-hit-target,44px);flex-direction:column;justify-content:center;align-items:center;gap:.16rem;padding:.3rem .25rem;font-size:.68rem;text-align:center}
:host([layout="bottom-bar"]) .nav-links>button[data-path] .lbl{overflow:hidden;text-overflow:ellipsis;max-width:100%}
@media (max-width:780px){:host([layout="top-bar"]) .mobile-bar,:host([layout="sidebar"]) .mobile-bar{display:flex}:host([layout="top-bar"]) nav,:host([layout="sidebar"]) nav{display:none}:host([layout="top-bar"][menu-open]) .drawer-backdrop,:host([layout="sidebar"][menu-open]) .drawer-backdrop{display:block;position:fixed;inset:0}:host([layout="top-bar"][menu-open]) nav,:host([layout="sidebar"][menu-open]) nav{display:flex;flex-direction:column;align-items:stretch;height:100%;position:fixed;inset-block:0;inset-inline-start:0;z-index:9991;width:min(290px,84vw);max-width:100%;overflow-y:auto;overscroll-behavior:contain;padding:1.1rem .75rem;background:var(--sbc-surface-deep,#08090d);box-shadow:18px 0 48px rgba(0,0,0,.82)}:host([layout="top-bar"][menu-open]) .nav-links,:host([layout="sidebar"][menu-open]) .nav-links{flex-direction:column;align-items:stretch}:host([layout="top-bar"][menu-open]) .nav-links>button[data-path] .ico,:host([layout="sidebar"][menu-open]) .nav-links>button[data-path] .ico{display:inline-flex}:host([layout="top-bar"][menu-open]) .close-btn,:host([layout="sidebar"][menu-open]) .close-btn{display:inline-flex}}
@media (prefers-reduced-motion:reduce){nav,nav button[data-path],.more-toggle,.menu-btn,.close-btn{transition:none}nav button[data-path]:active,.more-toggle:active{transform:none}}
`;
