/** Cinema-grade billboard stylesheet for `<sbc-hero>` with video preview and multi-stop scrims. */
export const HERO_STYLES = `
:host{display:block;max-width:100%}
.hero{box-sizing:border-box;position:relative;overflow:hidden;min-height:clamp(360px,50vh,520px);display:flex;flex-direction:column;justify-content:flex-end;border:1px solid var(--sbc-border,rgba(255,255,255,.08));border-radius:var(--sbc-radius-lg,14px);padding:clamp(1.75rem,4vw,3rem);color:var(--sbc-text,#f5f7fa);font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);background:var(--sbc-surface-deep,#08090d);box-shadow:var(--sbc-hero-shadow,0 24px 64px rgba(0,0,0,.72))}
:host([full-bleed]) .hero{border-radius:0;border:none;box-shadow:none;min-height:clamp(460px,62vh,620px);padding:clamp(4.5rem,7vw,6rem) clamp(1.75rem,4vw,3rem) clamp(4.2rem,7vw,5.6rem)}
.hero-media{position:absolute;inset:0;z-index:0;overflow:hidden;background:var(--sbc-hero-gradient,linear-gradient(125deg,#0b0c10 0%,#141722 55%,#1d151b 100%))}
.hero-img,.hero-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 28%;display:block}
.hero-scrim-h{position:absolute;inset:0;background:linear-gradient(90deg,rgba(11,12,16,.92) 0%,rgba(11,12,16,.68) 38%,rgba(11,12,16,.14) 72%,rgba(11,12,16,.05) 100%);pointer-events:none}
.hero-scrim-v{position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,12,16,.48) 0%,rgba(11,12,16,.06) 28%,rgba(11,12,16,.42) 72%,var(--sbc-canvas,#0b0c10) 100%);pointer-events:none}
.hero-body{position:relative;z-index:2;max-width:640px}
.eyebrow{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;margin-bottom:.7rem}
.kind-pill{font-size:.7rem;font-weight:700;letter-spacing:var(--sbc-eyebrow-tracking,.12em);text-transform:uppercase;padding:.22rem .6rem;border-radius:4px;background:var(--sbc-primary,#e50914);color:var(--sbc-on-primary,#fff)}
.meta{font-size:.85rem;color:rgba(241,245,249,.88);font-weight:500;text-shadow:0 1px 12px rgba(0,0,0,.6)}
h2{margin:0 0 .65rem;font-family:var(--sbc-font-display,system-ui,sans-serif);font-size:clamp(1.85rem,3.6vw,3.1rem);font-weight:var(--sbc-display-weight,800);letter-spacing:var(--sbc-display-tracking,-.03em);line-height:1.06;color:#fff;text-shadow:0 2px 24px rgba(0,0,0,.55)}
p{margin:0 0 1.4rem;color:rgba(241,245,249,.88);text-shadow:0 1px 14px rgba(0,0,0,.6);max-width:54ch;font-size:.98rem;line-height:1.55;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.actions{display:flex;gap:.75rem;flex-wrap:wrap;align-items:center}
button.cta{display:inline-flex;align-items:center;justify-content:center;gap:.48rem;padding:.72rem 1.45rem;border-radius:var(--sbc-radius-sm,8px);border:1px solid transparent;font-family:inherit;font-weight:700;font-size:.94rem;cursor:pointer;transition:transform 140ms cubic-bezier(.22,1,.36,1),background 140ms ease,border-color 140ms ease}
button.play{background:#fff;color:#0b0c10;box-shadow:0 8px 24px rgba(0,0,0,.42)}
button.play:hover{background:#e5e7eb;transform:translateY(-1px)}
button.secondary{background:var(--sbc-hud-hover, rgba(255,255,255,.12));color:#fff;border-color:var(--sbc-hud-border, rgba(255,255,255,.16));backdrop-filter:blur(12px)}
button.secondary:hover{background:var(--sbc-hud-track, rgba(255,255,255,.2));border-color:var(--sbc-hud-border-strong, rgba(255,255,255,.32));transform:translateY(-1px)}
button.cta:active,.icon-btn:active{transform:scale(.975)}
.preview-controls{position:absolute;z-index:3;inset-inline-end:clamp(1rem,3vw,2rem);bottom:clamp(1rem,3vw,2rem);display:flex;align-items:center;gap:.5rem}
.icon-btn{display:inline-flex;align-items:center;justify-content:center;gap:.35rem;height:36px;padding:0 .75rem;border-radius:999px;border:1px solid var(--sbc-hud-border, rgba(255,255,255,.22));background:rgba(11,12,16,.64);backdrop-filter:blur(12px);color:#f5f7fa;font-family:inherit;font-size:.76rem;font-weight:600;cursor:pointer;transition:background 140ms ease,border-color 140ms ease,transform 140ms ease}
.icon-btn:hover{background:var(--sbc-hud-hover, rgba(255,255,255,.16));border-color:var(--sbc-hud-border-strong, rgba(255,255,255,.45))}
button:focus-visible{outline:none;border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow,0 0 0 2px var(--sbc-border-hover, rgba(255,255,255,.92)))}
@media (max-width:560px){.preview-controls{top:.9rem;bottom:auto}.hero{min-height:340px}}
@media (prefers-reduced-motion:reduce){button.cta,.icon-btn{transition:none}button.play:hover,button.secondary:hover,button.cta:active,.icon-btn:active{transform:none}}
`;

const ico = (b: string, s = 16, fill = 'none'): string =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;

/** Monochrome hero action and preview-audio icons used by `<sbc-hero>`. */
export const HERO_ICONS = Object.freeze({
  play: ico('<polygon points="6 4 20 12 6 20 6 4"/>', 16, 'currentColor'),
  plus: ico('<path d="M12 5v14M5 12h14"/>'),
  info: ico('<circle cx="12" cy="12" r="9"/><path d="M12 16v-4m0-4h.01"/>'),
  volOff: ico('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19"/><path d="m23 9-6 6m0-6 6 6"/>', 15),
  volOn: ico('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14"/>', 15),
});
