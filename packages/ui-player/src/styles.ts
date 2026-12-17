import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

export const PLAYER_STYLES = `${SBC_INTERACTIVE_CSS}
@keyframes livePulse{0%,100%{opacity:1}50%{opacity:.35}}
.stage{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.18));border-radius:var(--sbc-radius-lg,14px);padding:1.15rem;color:var(--sbc-text,#f5f7fa);font-family:var(--sbc-font-sans,system-ui,sans-serif);box-shadow:var(--sbc-hero-shadow,0 24px 56px rgba(0,0,0,.72))}
.topbar{display:flex;justify-content:space-between;align-items:center;gap:.75rem;margin-bottom:.75rem}
.pill{font-size:.74rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:.24rem .65rem;border-radius:var(--sbc-radius-pill,999px);background:var(--sbc-surface-alt,#1b1e28);color:var(--sbc-primary,#e50914);border:1px solid var(--sbc-border,rgba(255,255,255,.12))}
.pill.live{display:inline-flex;align-items:center;gap:.35rem;background:var(--sbc-danger,#e50914);color:#fff;border-color:transparent}
.pill.live::before{content:'';width:6px;height:6px;border-radius:50%;background:#fff;animation:livePulse 1.5s ease-in-out infinite}
.viewport{position:relative;background:#040508;border-radius:var(--sbc-radius-md,10px);min-height:220px;display:flex;align-items:center;justify-content:center;overflow:hidden;margin-bottom:.75rem;border:1px solid var(--sbc-border,rgba(255,255,255,.1))}
video{width:100%;max-height:440px;display:block;background:#000}
.url-bar{display:flex;gap:.5rem;margin-bottom:.7rem}
.url-bar input{flex:1;min-width:0;padding:.48rem .75rem;border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-deep,#08090d);color:var(--sbc-text,#f5f7fa);font-size:.84rem}
.caption-overlay{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);max-width:88%;padding:.28rem .7rem;border-radius:6px;text-align:center;pointer-events:none;white-space:pre-line;display:none;z-index:4}
.rating-bug{position:absolute;top:14px;inset-inline-start:14px;background:rgba(8,9,13,.82);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.1);border-inline-start:3px solid var(--sbc-primary,#e50914);color:var(--sbc-text,#f5f7fa);padding:.35rem .65rem;border-radius:6px;font:800 .8rem/1.3 var(--sbc-font-sans,system-ui,sans-serif);display:none;pointer-events:none}
.scrub-preview{position:absolute;bottom:52px;inset-inline-end:12px;max-width:calc(100% - 24px);background:rgba(14,16,23,.9);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.18);color:var(--sbc-text,#f5f7fa);padding:.35rem;border-radius:8px;font:600 .74rem var(--sbc-font-mono,monospace);font-variant-numeric:tabular-nums;box-shadow:0 12px 28px rgba(0,0,0,.65);display:none;text-align:center}
.scrub-preview img{display:none;width:160px;height:90px;object-fit:cover;border-radius:4px;margin-bottom:.25rem}
.scrubber-row{display:grid;grid-template-columns:auto 1fr auto;gap:.65rem;align-items:center;margin-bottom:.75rem;font:700 .78rem var(--sbc-font-mono,monospace);font-variant-numeric:tabular-nums;color:var(--sbc-text-muted,#8b93a4)}
input[type="range"]{width:100%;height:4px;accent-color:var(--sbc-primary,#e50914);cursor:pointer;transition:height 140ms ease}
input[type="range"]:hover{height:6px}
.controls{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}
button,select{padding:.46rem .82rem;border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-alt,#1b1e28);color:var(--sbc-text,#f5f7fa);cursor:pointer;font-weight:700;font-size:.82rem}
button:hover,select:hover{background:var(--sbc-surface-elevated,#232734);border-color:rgba(255,255,255,.28)}
button.primary{background:var(--sbc-cta-gradient,linear-gradient(180deg,#e50914,#c80710));color:var(--sbc-on-primary,#fff);border-color:transparent}
button.primary:hover{background:var(--sbc-primary-hover,#ff2330)}
.vol-wrap{display:inline-flex;align-items:center;gap:.35rem}
.vol-wrap input{width:72px}
.banner{margin-top:.7rem;padding:.6rem .85rem;border-radius:var(--sbc-radius-sm,6px);background:rgba(255,255,255,.06);border:1px solid var(--sbc-border-accent,#fff);color:var(--sbc-text,#f5f7fa);font-size:.84rem;display:none;justify-content:space-between;align-items:center;gap:.5rem}
.banner.error{background:rgba(229,9,20,.18);border-color:var(--sbc-danger,#e50914);color:#ffe4e6}
.qos{font:500 .74rem var(--sbc-font-mono,monospace);font-variant-numeric:tabular-nums;color:var(--sbc-highlight,#e2e8f0);margin-top:.6rem}
`;
