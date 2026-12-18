import { escapeHtml } from '../domUtils.ts';
import type { ResolvedDisplayLayout } from '../layout/displayTypes.ts';
import type { LayoutSweepAuditReport } from './layoutInspectorAudit.ts';
import { LAYOUT_BREAKPOINT_TICKS, LAYOUT_INSPECTOR_PRESETS } from './layoutInspectorPresets.ts';

/** Render input snapshot for `<sbc-layout-inspector>`. */
export interface LayoutInspectorRenderState {
  readonly open: boolean;
  readonly layout: ResolvedDisplayLayout;
  readonly activePresetId: string | null;
  readonly boxLeaks: number;
  readonly shareableQuery: string;
  readonly lastAudit: LayoutSweepAuditReport | null;
}

const INSPECTOR_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 20h8M12 18v2M7 9h4M7 13h10"/></svg>';

/** Cinema-grade glassmorphic stylesheet for `<sbc-layout-inspector>`. */
export const LAYOUT_INSPECTOR_STYLES = `
:host{display:inline-block;font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);color:var(--sbc-text,#f5f7fa)}
.trigger{display:inline-flex;align-items:center;gap:.45rem;min-height:36px;padding:0 .85rem;border-radius:999px;border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));background:rgba(11,12,16,.86);backdrop-filter:blur(16px);color:#f5f7fa;font-size:.78rem;font-weight:700;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.45)}
.trigger:hover,.trigger:focus-visible{border-color:#fff;outline:none}
.panel{position:fixed;right:18px;bottom:18px;z-index:var(--sbc-z-drawer,65);width:min(440px,calc(100vw - 24px));max-height:calc(100vh - 36px);overflow-y:auto;padding:1rem;border-radius:14px;background:rgba(11,12,16,.96);border:1px solid rgba(255,255,255,.12);box-shadow:0 24px 64px rgba(0,0,0,.78),inset 0 1px 0 rgba(255,255,255,.08);backdrop-filter:blur(20px);display:grid;gap:.82rem}
.head{display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding-bottom:.6rem;border-bottom:1px solid rgba(255,255,255,.08)}
.title{margin:0;font-size:.94rem;font-weight:800;letter-spacing:-.01em}
.sub{font-size:.72rem;color:var(--sbc-text-muted,#8b93a4)}
.btn{min-height:36px;padding:.35rem .72rem;border-radius:8px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#f5f7fa;font-size:.76rem;font-weight:700;cursor:pointer;font-family:inherit}
.btn:hover,.btn:focus-visible{border-color:#fff;outline:none}
.btn.active{background:#fff;color:#0b0c10;border-color:#fff}
.btn.primary{background:var(--sbc-primary,#e50914);border-color:transparent;color:#fff}
.sec{display:grid;gap:.45rem}
.sec-label{font-size:.68rem;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--sbc-text-muted,#8b93a4)}
.switch-row{display:flex;align-items:center;justify-content:space-between;gap:.6rem;padding:.55rem .7rem;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);font-size:.8rem}
.chips{display:flex;flex-wrap:wrap;gap:.38rem}
.chip{min-height:36px;padding:.28rem .6rem;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#cbd2dc;font-size:.72rem;font-weight:600;cursor:pointer;font-family:inherit}
.chip.active{background:#fff;color:#0b0c10;border-color:#fff}
.chip:focus-visible{outline:2px solid #fff;outline-offset:1px}
.dim-row{display:grid;grid-template-columns:1fr auto 1fr auto;gap:.42rem;align-items:center}
.num{min-height:36px;width:100%;padding:.3rem .52rem;border-radius:8px;border:1px solid rgba(255,255,255,.14);background:#090a0f;color:#f5f7fa;font:700 .8rem ui-monospace,monospace;font-variant-numeric:tabular-nums}
.range{width:100%;accent-color:var(--sbc-primary,#e50914)}
.ticks{display:flex;justify-content:space-between;font:600 .68rem ui-monospace,monospace;color:var(--sbc-text-muted,#8b93a4);font-variant-numeric:tabular-nums}
.readout{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.38rem}
.cell{padding:.44rem .52rem;border-radius:8px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);font-variant-numeric:tabular-nums}
.cell b{display:block;font-size:.64rem;text-transform:uppercase;letter-spacing:.06em;color:#8b93a4}
.cell span{font-size:.78rem;font-weight:700}
.ok{color:#4ade80}.warn{color:#f87171}
.query{font:600 .72rem ui-monospace,monospace;color:#cbd2dc;background:#090a0f;border:1px solid rgba(255,255,255,.08);border-radius:8px;padding:.4rem .55rem;overflow-x:auto;white-space:nowrap}
.foot{display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap}
@media (max-width:480px){.trigger{min-width:36px;padding:0 .55rem;gap:0;justify-content:center}.trigger-label{display:none}.panel{right:12px;bottom:calc(74px + env(safe-area-inset-bottom,0px));max-height:calc(100dvh - 96px)}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
@media (forced-colors:active){.panel,.btn,.chip{border:1px solid CanvasText}}
`;

/** Renders the complete shadow DOM markup for `<sbc-layout-inspector>`. */
export function renderLayoutInspectorMarkup(state: LayoutInspectorRenderState): string {
  const { open, layout, activePresetId, boxLeaks, shareableQuery, lastAudit } = state;
  const trigger = `<button type="button" class="trigger" data-action="toggle" aria-expanded="${open ? 'true' : 'false'}" aria-label="Inspect Layout" title="Inspect Layout (Shift+D)">${INSPECTOR_ICON}<span class="trigger-label">Inspect Layout</span></button>`;
  if (!open) return `<style>${LAYOUT_INSPECTOR_STYLES}</style>${trigger}`;

  const chips = LAYOUT_INSPECTOR_PRESETS.map(
    (p) => `<button type="button" class="chip${activePresetId === p.id ? ' active' : ''}" data-preset="${escapeHtml(p.id)}" aria-pressed="${activePresetId === p.id ? 'true' : 'false'}">${escapeHtml(p.label)}</button>`,
  ).join('');

  const ticks = LAYOUT_BREAKPOINT_TICKS.map((w) => `<span>${w}</span>`).join('');
  const sweepText = lastAudit
    ? `Sweep ${lastAudit.totalSteps} steps · ${lastAudit.totalLeaks} leaks (${lastAudit.passed ? 'PASS' : 'FAIL'})`
    : 'Run 11-step 320px–1920px box containment sweep';

  return `<style>${LAYOUT_INSPECTOR_STYLES}</style>${trigger}<aside class="panel" role="dialog" aria-label="Display Matrix Layout Inspector">
    <div class="head"><div><h2 class="title">Display Matrix Inspector</h2><div class="sub">RFC-005 Container Matrix · Live Controls</div></div><button type="button" class="btn" data-action="close">Close</button></div>
    <div class="sec"><span class="sec-label">1. Feature Flag</span><label class="switch-row"><span><strong>Strict Binding (Auto)</strong></span><input type="checkbox" data-control="strict" ${layout.strictBinding ? 'checked' : ''} aria-label="Strict Binding Auto" /></label></div>
    <div class="sec"><span class="sec-label">2. DeviceContext Presets</span><div class="chips">${chips}</div></div>
    <div class="sec"><span class="sec-label">3. Precision W × H &amp; 0 → 1 Scale</span>
      <div class="dim-row">
        <input class="num" type="number" min="240" max="3840" data-control="width" value="${Math.round(layout.containerWidth)}" aria-label="Simulated container width in pixels" />
        <span>×</span>
        <input class="num" type="number" min="240" max="2160" data-control="height" value="${Math.round(layout.containerHeight)}" aria-label="Simulated container height in pixels" />
        <button type="button" class="btn" data-action="rotate" aria-label="Rotate width and height">⇄ Rotate</button>
      </div>
      <input class="range" type="range" min="0" max="1" step="0.01" data-control="scale" value="${layout.scale01.toFixed(2)}" aria-label="Continuous 0 to 1 layout scale" />
      <div class="ticks">${ticks}</div>
    </div>
    <div class="sec"><span class="sec-label">4. Live Matrix Readout &amp; Audit</span>
      <div class="readout">
        <div class="cell"><b>mode</b><span data-readout="mode">${escapeHtml(layout.mode)}</span></div>
        <div class="cell"><b>navChrome</b><span data-readout="navChrome">${escapeHtml(layout.navChrome)}</span></div>
        <div class="cell"><b>gridColumns</b><span data-readout="gridColumns">${layout.gridColumns}</span></div>
        <div class="cell"><b>heroDensity</b><span data-readout="heroDensity">${escapeHtml(layout.heroDensity)}</span></div>
        <div class="cell"><b>strictBinding</b><span data-readout="strictBinding">${String(layout.strictBinding)}</span></div>
        <div class="cell"><b>Box Leaks</b><span data-readout="boxLeaks" class="${boxLeaks === 0 ? 'ok' : 'warn'}">${boxLeaks}</span></div>
      </div>
      <div class="foot">
        <span class="sub" data-readout="sweep">${escapeHtml(sweepText)}</span>
        <button type="button" class="btn primary" data-action="sweep">Run 0→1 Sweep</button>
      </div>
      <div class="query" data-readout="query">URL: ${escapeHtml(shareableQuery || '(auto — clean URL)')}</div>
    </div>
  </aside>`;
}
