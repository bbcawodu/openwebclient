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
.trigger{display:inline-flex;align-items:center;gap:.45rem;min-height:36px;padding:0 .85rem;border-radius:999px;border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));background:var(--sbc-surface-glass,rgba(11,12,16,.86));backdrop-filter:blur(16px);color:var(--sbc-text,#f5f7fa);font-size:.78rem;font-weight:700;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.25)}
.trigger:hover,.trigger:focus-visible{border-color:var(--sbc-border-accent,#fff);outline:none}
.panel{position:fixed;right:18px;bottom:18px;z-index:var(--sbc-z-drawer,65);width:min(440px,calc(100vw - 24px));max-height:calc(100vh - 36px);overflow-y:auto;padding:1rem;border-radius:14px;background:var(--sbc-surface,rgba(11,12,16,.96));border:1px solid var(--sbc-border-strong,rgba(255,255,255,.12));box-shadow:0 24px 64px rgba(0,0,0,.38),var(--sbc-rim,inset 0 1px 0 rgba(255,255,255,.08));backdrop-filter:blur(20px);display:grid;gap:.82rem}
.head{display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding-bottom:.6rem;border-bottom:1px solid var(--sbc-border,rgba(255,255,255,.08))}
.title{margin:0;font-size:.94rem;font-weight:800;letter-spacing:-.01em}
.sub{font-size:.72rem;color:var(--sbc-text-muted,#8b93a4)}
.btn{min-height:36px;padding:.35rem .72rem;border-radius:8px;border:1px solid var(--sbc-border-strong,rgba(255,255,255,.14));background:var(--sbc-surface-elevated,rgba(255,255,255,.06));color:var(--sbc-text,#f5f7fa);font-size:.76rem;font-weight:700;cursor:pointer;font-family:inherit}
.btn:hover,.btn:focus-visible{border-color:var(--sbc-border-accent,#fff);outline:none}
.btn.active{background:var(--sbc-text,#fff);color:var(--sbc-canvas,#0b0c10);border-color:var(--sbc-text,#fff)}
.btn.primary{background:var(--sbc-primary,#e50914);border-color:transparent;color:#fff}
.sec{display:grid;gap:.45rem}
.sec-head{display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.sec-label{font-size:.68rem;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--sbc-text-muted,#8b93a4)}
.switch-row{display:flex;align-items:center;justify-content:space-between;gap:.6rem;padding:.55rem .7rem;border-radius:10px;background:var(--sbc-surface-elevated,rgba(255,255,255,.04));border:1px solid var(--sbc-border,rgba(255,255,255,.08));font-size:.8rem}
.chips{display:flex;flex-wrap:wrap;gap:.38rem}
.chip{min-height:36px;padding:.28rem .6rem;border-radius:999px;border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-elevated,rgba(255,255,255,.05));color:var(--sbc-text-secondary,#cbd2dc);font-size:.72rem;font-weight:600;cursor:pointer;font-family:inherit}
.chip.active{background:var(--sbc-text,#fff);color:var(--sbc-canvas,#0b0c10);border-color:var(--sbc-text,#fff)}
.chip:focus-visible{outline:2px solid var(--sbc-border-accent,#fff);outline-offset:1px}
.dim-row{display:grid;grid-template-columns:1fr auto 1fr auto;gap:.42rem;align-items:center}
.num{min-height:36px;width:100%;padding:.3rem .52rem;border-radius:8px;border:1px solid var(--sbc-border-strong,rgba(255,255,255,.14));background:var(--sbc-surface-deep,#090a0f);color:var(--sbc-text,#f5f7fa);font:700 .8rem ui-monospace,monospace;font-variant-numeric:tabular-nums}
.range{width:100%;min-height:var(--sbc-hit-target-min,40px);margin:0;cursor:pointer;touch-action:pan-y;accent-color:var(--sbc-primary,#e50914)}
.ticks{display:flex;justify-content:space-between;font:600 .68rem ui-monospace,monospace;color:var(--sbc-text-muted,#8b93a4);font-variant-numeric:tabular-nums}
.readout{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.38rem}
.cell{padding:.44rem .52rem;border-radius:8px;background:var(--sbc-surface-elevated,rgba(255,255,255,.04));border:1px solid var(--sbc-border,rgba(255,255,255,.08));font-variant-numeric:tabular-nums}
.cell b{display:block;font-size:.64rem;text-transform:uppercase;letter-spacing:.06em;color:var(--sbc-text-muted,#8b93a4)}
.cell span{font-size:.78rem;font-weight:700}
.ok{color:#16a34a}.warn{color:#dc2626}
.query{font:600 .72rem ui-monospace,monospace;color:var(--sbc-text-secondary,#cbd2dc);background:var(--sbc-surface-deep,#090a0f);border:1px solid var(--sbc-border,rgba(255,255,255,.08));border-radius:8px;padding:.4rem .55rem;overflow-x:auto;white-space:nowrap}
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
    <div class="sec"><div class="sec-head"><span class="sec-label">3. Precision W × H &amp; 0 → 1 Scale</span><span class="sub" data-readout="scale">${layout.scale01.toFixed(2)} · ${Math.round(layout.containerWidth)}×${Math.round(layout.containerHeight)}px</span></div>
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

/** Patches `<sbc-layout-inspector>` live readouts in-place so slider dragging never destroys Shadow DOM nodes. */
export function patchLayoutInspectorReadouts(
  root: ShadowRoot | null,
  state: LayoutInspectorRenderState,
  skipScaleValue = false,
): boolean {
  if (!root || !state.open) return false;
  const modeEl = root.querySelector('[data-readout="mode"]');
  if (!modeEl) return false;

  const { layout, activePresetId, boxLeaks, shareableQuery } = state;
  const activeEl = Reflect.get(root, 'activeElement') as unknown;
  const readouts: ReadonlyArray<readonly [string, string]> = [
    ['navChrome', layout.navChrome], ['gridColumns', String(layout.gridColumns)], ['heroDensity', layout.heroDensity],
    ['strictBinding', String(layout.strictBinding)], ['query', `URL: ${shareableQuery || '(auto — clean URL)'}`],
    ['scale', `${layout.scale01.toFixed(2)} · ${Math.round(layout.containerWidth)}×${Math.round(layout.containerHeight)}px`],
  ];

  modeEl.textContent = layout.mode;
  for (const [key, txt] of readouts) { const el = root.querySelector(`[data-readout="${key}"]`); if (el) el.textContent = txt; }

  const leaksEl = root.querySelector('[data-readout="boxLeaks"]');
  if (leaksEl) { leaksEl.textContent = String(boxLeaks); leaksEl.classList?.toggle('ok', boxLeaks === 0); leaksEl.classList?.toggle('warn', boxLeaks > 0); }

  const strictEl = root.querySelector('input[data-control="strict"]') as HTMLInputElement | null;
  if (strictEl) strictEl.checked = layout.strictBinding;
  const wEl = root.querySelector('input[data-control="width"]') as HTMLInputElement | null;
  if (wEl && activeEl !== wEl) wEl.value = String(Math.round(layout.containerWidth));

  const hEl = root.querySelector('input[data-control="height"]') as HTMLInputElement | null;
  if (hEl && activeEl !== hEl) hEl.value = String(Math.round(layout.containerHeight));
  const sEl = root.querySelector('input[data-control="scale"]') as HTMLInputElement | null;
  if (sEl && !skipScaleValue && activeEl !== sEl) sEl.value = layout.scale01.toFixed(2);

  root.querySelectorAll('button[data-preset]').forEach((btn) => {
    const isActive = btn.getAttribute('data-preset') === activePresetId;
    btn.classList?.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
  return true;
}
