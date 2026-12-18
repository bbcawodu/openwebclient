import { escapeHtml } from '../domUtils.ts';

/** Selectable option rendered as an LRUD-safe pill button inside `<sbc-devtools-overlay>`. */
export interface DevToolsOptionItem {
  readonly id: string;
  readonly label: string;
}

/** Live Display Matrix & continuous `0 -> 1` dogfooding controls surfaced inside `<sbc-devtools-overlay>`. */
export interface DevToolsLayoutControl {
  readonly activeMode: string;
  readonly navChrome: string;
  readonly strictBinding: boolean;
  readonly isOverridden: boolean;
  readonly overrideMode: string;
  readonly scale01: number;
  readonly containerWidth: number;
  readonly containerHeight: number;
  readonly modeOptions: ReadonlyArray<DevToolsOptionItem>;
}

/** Monochrome sliders icon rendered inside compact `<sbc-devtools-overlay compact>` triggers. */
export const DEVTOOLS_SLIDERS_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2"/>' +
  '<line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2"/>' +
  '<line x1="4" y1="17" x2="20" y2="17"/><circle cx="11" cy="17" r="2"/></svg>';

/** Renders an LRUD-safe radiogroup pill selector inside `<sbc-devtools-overlay>`. */
export function renderDevToolsPillGroup(
  kind: 'theme' | 'target' | 'source' | 'layout',
  label: string,
  activeId: string | undefined,
  options: ReadonlyArray<DevToolsOptionItem> | undefined,
): string {
  if (!options || options.length === 0) return '';

  const buttons = options
    .map((opt) => {
      const active = opt.id === activeId;
      return `<button type="button" class="pill" role="radio" aria-checked="${active ? 'true' : 'false'}" data-focusable="true" data-${kind}="${escapeHtml(opt.id)}">${escapeHtml(opt.label)}</button>`;
    })
    .join('');

  return `<div class="sec"><span class="sec-label">${escapeHtml(label)}</span><div class="pill-grid" role="radiogroup" aria-label="${escapeHtml(label)}">${buttons}</div></div>`;
}

/** Renders the Display Matrix `strictBinding` toggle, layout override pills, and continuous `0 -> 1` dogfood slider. */
export function renderDevToolsLayoutSection(ctrl: DevToolsLayoutControl | undefined): string {
  if (!ctrl) return '';

  const scaleVal = Math.min(1, Math.max(0, Number(ctrl.scale01) || 0)).toFixed(2);
  const modeGroup = renderDevToolsPillGroup('layout', 'Layout Override', ctrl.overrideMode, ctrl.modeOptions);

  return `<div class="sec"><span class="sec-label">Display Matrix &amp; Dogfood Scale</span><div class="meta-box"><div class="row"><strong data-layout-readout="true">${escapeHtml(ctrl.activeMode)} · ${escapeHtml(ctrl.navChrome)}</strong><span data-layout-dims="true">${ctrl.containerWidth}×${ctrl.containerHeight}px (${scaleVal})</span></div><label class="toggle-row"><input type="checkbox" data-layout-strict="true" ${ctrl.strictBinding ? 'checked' : ''} /><span>strictBinding (auto ResizeObserver)</span></label><div class="slider-wrap"><div class="row"><span>Dogfood Scale 0 → 1</span><span data-scale-readout="true">${scaleVal} (${ctrl.containerWidth}px)</span></div><input type="range" min="0" max="1" step="0.01" value="${scaleVal}" data-layout-scale="true" aria-label="Dogfood Scale 0 to 1" /></div></div></div>${modeGroup}`;
}

/** Updates DevTools layout readout elements in-place without destroying focus during slider scrubbing. */
export function syncDevToolsLayoutReadout(root: ShadowRoot | null, ctrl: DevToolsLayoutControl | undefined): boolean {
  if (!ctrl || !root) return false;
  const readout = root.querySelector('[data-layout-readout]');
  const dims = root.querySelector('[data-layout-dims]');
  const scaleTxt = root.querySelector('[data-scale-readout]');
  if (!readout || !dims || !scaleTxt) return false;

  const sVal = Math.min(1, Math.max(0, Number(ctrl.scale01) || 0)).toFixed(2);
  readout.textContent = `${ctrl.activeMode} · ${ctrl.navChrome}`;
  dims.textContent = `${ctrl.containerWidth}×${ctrl.containerHeight}px (${sVal})`;
  scaleTxt.textContent = `${sVal} (${ctrl.containerWidth}px)`;

  const strictInput = root.querySelector('[data-layout-strict]') as HTMLInputElement | null;
  if (strictInput) strictInput.checked = ctrl.strictBinding;
  return true;
}

/** Stylesheet for the production-blended, LRUD-navigable `<sbc-devtools-overlay>` component. */
export const DEVTOOLS_OVERLAY_STYLES = `
:host{display:inline-flex;align-items:center}
.trigger{display:inline-flex;align-items:center;gap:.42rem;padding:.42rem .78rem;border-radius:var(--sbc-radius-pill,999px);border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface,rgba(20,22,29,.86));color:var(--sbc-text-secondary,#cbd2dc);font-family:var(--sbc-font-sans,system-ui,sans-serif);font-size:.78rem;font-weight:600;cursor:pointer;opacity:.88;transition:opacity 140ms ease,border-color 140ms ease,background 140ms ease}
.trigger.compact{width:36px;height:36px;padding:0;justify-content:center;background:var(--sbc-surface-glass,rgba(20,22,29,.86));border-color:var(--sbc-border-strong,rgba(255,255,255,.16));color:var(--sbc-text,#f5f7fa)}
.trigger:hover,.trigger:focus-visible{opacity:1;border-color:var(--sbc-border-accent,#fff);color:var(--sbc-text,#f5f7fa);background:var(--sbc-surface-hover,rgba(255,255,255,.12));box-shadow:var(--sbc-focus-glow,0 0 0 2px var(--sbc-border-hover, rgba(255,255,255,.85)));outline:none}
.trigger-dot{width:7px;height:7px;border-radius:50%;background:var(--sbc-primary,#e50914)}
.kbd{font-size:.68rem;padding:.08rem .34rem;border-radius:4px;background:var(--sbc-tint-subtle, rgba(255,255,255,.07));color:var(--sbc-text-muted,#8b93a4)}
.backdrop{position:fixed;inset:0;z-index:9998;background:rgba(4,5,9,.68);backdrop-filter:blur(4px);overscroll-behavior:contain}
.drawer{position:fixed;inset-block:0;inset-inline-end:0;z-index:9999;width:min(400px,94vw);overflow-y:auto;overscroll-behavior:contain;background:var(--sbc-surface-deep,#08090d);border-inline-start:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));box-shadow:-18px 0 48px rgba(0,0,0,.78);padding:1.1rem 1.15rem 1.5rem;display:flex;flex-direction:column;gap:1rem;color:var(--sbc-text,#f5f7fa);font-family:var(--sbc-font-sans,system-ui,sans-serif);font-size:.82rem}
.drawer-head{display:flex;justify-content:space-between;align-items:center;gap:.6rem;padding-bottom:.75rem;border-bottom:1px solid var(--sbc-border,rgba(255,255,255,.08))}
.drawer-title{font-size:.96rem;font-weight:800;color:var(--sbc-text,#f5f7fa);margin:0}
.drawer-sub{font-size:.74rem;color:var(--sbc-text-muted,#8b93a4);margin-top:.15rem}
.sec{display:flex;flex-direction:column;gap:.45rem}
.sec-label{font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--sbc-text-secondary,#cbd2dc)}
.pill-grid{display:flex;flex-wrap:wrap;gap:.4rem}
.pill,.close-btn,.flag-btn{padding:.42rem .68rem;border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border,rgba(255,255,255,.1));background:var(--sbc-surface,#14161d);color:var(--sbc-text,#f5f7fa);font-size:.77rem;font-weight:600;cursor:pointer;transition:border-color 130ms ease,background 130ms ease}
.pill[aria-checked="true"]{background:var(--sbc-primary,#e50914);color:var(--sbc-on-primary,#fff);border-color:transparent}
.pill:hover,.pill:focus-visible,.close-btn:hover,.close-btn:focus-visible,.flag-btn:hover,.flag-btn:focus-visible{border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow,0 0 0 2px var(--sbc-border-hover, rgba(255,255,255,.85)));outline:none}
.row{display:flex;justify-content:space-between;align-items:center;gap:.5rem}
.meta-box{background:var(--sbc-surface,rgba(255,255,255,.04));border:1px solid var(--sbc-border,rgba(255,255,255,.08));border-radius:8px;padding:.6rem .75rem;font-size:.74rem;line-height:1.45}
.toggle-row{display:flex;align-items:center;gap:.5rem;margin-top:.5rem;cursor:pointer;font-weight:600;color:var(--sbc-text,#f5f7fa)}
.toggle-row input{accent-color:var(--sbc-primary,#e50914);width:16px;height:16px;cursor:pointer}
.slider-wrap{display:flex;flex-direction:column;gap:.3rem;margin-top:.55rem}
.slider-wrap input[type="range"]{width:100%;min-height:var(--sbc-hit-target-min,40px);margin:0;touch-action:pan-y;accent-color:var(--sbc-primary,#e50914);cursor:pointer}
pre{margin:.35rem 0 0;padding:.55rem;border-radius:6px;background:var(--sbc-surface-elevated,rgba(0,0,0,.38));color:var(--sbc-text-secondary,#cbd2dc);font-family:ui-monospace,monospace;font-size:.71rem;white-space:pre-wrap;overflow-x:auto}
`;
