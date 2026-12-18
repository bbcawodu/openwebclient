import { BaseElement, emitComponentEvent, ensureShadowRoot } from '../domUtils.ts';
import type { ContainerDisplayMatrixController } from '../layout/containerLayoutObserver.ts';
import { resolveDisplayLayout } from '../layout/displayMatrix.ts';
import type { ResolvedDisplayLayout } from '../layout/displayTypes.ts';
import { measureElementBoxLeaks, runContinuousSweepAudit, type ContainmentNodeLike, type LayoutSweepAuditReport } from './layoutInspectorAudit.ts';
import { buildLayoutInspectorQuery, findLayoutInspectorPreset, syncLayoutInspectorUrl } from './layoutInspectorPresets.ts';
import { patchLayoutInspectorReadouts, renderLayoutInspectorMarkup } from './layoutInspectorStyles.ts';

const readNum = (n: unknown): number => (n && typeof n === 'object' ? Number(Reflect.get(n, 'value')) : Number.NaN);
const readChecked = (n: unknown): boolean => Boolean(n && typeof n === 'object' && Reflect.get(n, 'checked'));

/** Progressive-disclosure DevTools inspector bound to `bindContainerDisplayMatrix` (`<sbc-layout-inspector>`). */
export class SbcLayoutInspector extends BaseElement {
  private _controller: ContainerDisplayMatrixController | null = null;
  private _targetElement: ContainmentNodeLike | null = null;
  private _open = false;
  private _syncUrl = true;
  private _activePresetId: string | null = null;
  private _lastAudit: LayoutSweepAuditReport | null = null;
  private _boxLeaks = 0;
  private _shareableQuery = '';

  get open(): boolean { return this._open; }
  set open(val: boolean) { this._open = Boolean(val); this.render(); }
  get syncUrl(): boolean { return this._syncUrl; }
  set syncUrl(val: boolean) { this._syncUrl = Boolean(val); }
  get controller(): ContainerDisplayMatrixController | null { return this._controller; }
  set controller(ctrl: ContainerDisplayMatrixController | null) { this._controller = ctrl; this.syncState(false); }
  get targetElement(): ContainmentNodeLike | null { return this._targetElement; }
  set targetElement(el: ContainmentNodeLike | null) { this._targetElement = el; this.syncState(false); }
  get lastAuditReport(): LayoutSweepAuditReport | null { return this._lastAudit; }
  get boxLeaks(): number { return this._boxLeaks; }
  get shareableQuery(): string { return this._shareableQuery; }

  /** Attaches a live `bindContainerDisplayMatrix` controller and optional containment audit target. */
  attachController(ctrl: ContainerDisplayMatrixController, targetEl?: ContainmentNodeLike | null): void {
    this._controller = ctrl;
    if (targetEl !== undefined) this._targetElement = targetEl;
    this.syncState(false);
  }

  connectedCallback(): void { if (this.hasAttribute?.('open')) this._open = true; this.syncState(false); }

  private currentLayout(): ResolvedDisplayLayout {
    return this._controller
      ? this._controller.getLayout()
      : resolveDisplayLayout({ targetId: 'desktop-web', clientClass: 'browser' }, { width: 1280, height: 720 });
  }

  private syncState(emit: boolean, patchInPlace = false, skipScaleValue = false): ResolvedDisplayLayout {
    const layout = this.currentLayout();
    const baseSearch = typeof window !== 'undefined' ? window.location?.search ?? '' : '';

    this._boxLeaks = measureElementBoxLeaks(this._targetElement);
    this._shareableQuery = buildLayoutInspectorQuery(layout, baseSearch);
    if (this._syncUrl) syncLayoutInspectorUrl(this._shareableQuery);

    const patched = patchInPlace && patchLayoutInspectorReadouts(this.shadowRoot, {
      open: this._open, layout, activePresetId: this._activePresetId,
      boxLeaks: this._boxLeaks, shareableQuery: this._shareableQuery, lastAudit: this._lastAudit,
    }, skipScaleValue);
    if (!patched) this.render();

    if (emit) emitComponentEvent(this, 'sbc-layout-inspector-change', { layout, presetId: this._activePresetId, query: this._shareableQuery, boxLeaks: this._boxLeaks });
    return layout;
  }

  setStrictBinding(enabled: boolean): ResolvedDisplayLayout | null {
    if (!this._controller) return null;
    if (enabled) this._activePresetId = null;
    this._controller.setStrictBinding(Boolean(enabled));
    return this.syncState(true, true);
  }

  applyPreset(presetId: string): ResolvedDisplayLayout | null {
    const preset = findLayoutInspectorPreset(presetId);
    if (!preset || !this._controller) return null;

    this._activePresetId = preset.id;
    this._controller.setDeviceContext(preset.device);
    const layout = this._controller.setOverrideDimensions({ width: preset.width, height: preset.height });

    this.syncState(true, true);
    emitComponentEvent(this, 'sbc-layout-inspector-preset', { preset, layout });
    return layout;
  }

  applyDimensions(width: number, height: number): ResolvedDisplayLayout | null {
    if (!this._controller || !Number.isFinite(width) || !Number.isFinite(height) || width < 160 || height < 160) return null;
    this._activePresetId = null;
    this._controller.setOverrideDimensions({ width: Math.round(width), height: Math.round(height) });
    return this.syncState(true, true);
  }

  rotateDimensions(): ResolvedDisplayLayout | null { const cur = this.currentLayout(); return this.applyDimensions(cur.containerHeight, cur.containerWidth); }

  setScale(scale01: number): ResolvedDisplayLayout | null {
    if (!this._controller || !Number.isFinite(scale01)) return null;
    this._activePresetId = null;
    this._controller.setOverrideScale(scale01);
    return this.syncState(true, true, true);
  }

  runSweep(steps = 11): LayoutSweepAuditReport | null {
    if (!this._controller) return null;
    this._lastAudit = runContinuousSweepAudit(this._controller, this._targetElement, steps);
    this._boxLeaks = this._lastAudit.totalLeaks;

    this.render();
    emitComponentEvent(this, 'sbc-layout-inspector-sweep', { report: this._lastAudit });
    return this._lastAudit;
  }

  private setOpenState(next: boolean): void { this._open = next; this.render(); emitComponentEvent(this, 'sbc-layout-inspector-toggle', { open: this._open }); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    root.innerHTML = renderLayoutInspectorMarkup({
      open: this._open, layout: this.currentLayout(), activePresetId: this._activePresetId,
      boxLeaks: this._boxLeaks, shareableQuery: this._shareableQuery, lastAudit: this._lastAudit,
    });

    root.querySelector('button[data-action="toggle"]')?.addEventListener('click', () => this.setOpenState(!this._open));
    root.querySelector('button[data-action="close"]')?.addEventListener('click', () => this.setOpenState(false));
    if (!this._open) return;

    const strictInput = root.querySelector('input[data-control="strict"]');
    strictInput?.addEventListener('change', () => this.setStrictBinding(readChecked(strictInput)));
    root.querySelectorAll('button[data-preset]').forEach((btn) => btn.addEventListener('click', () => { const id = btn.getAttribute('data-preset') || ''; if (id) this.applyPreset(id); }));

    const wInput = root.querySelector('input[data-control="width"]'), hInput = root.querySelector('input[data-control="height"]');
    const onDimChange = (): void => { this.applyDimensions(readNum(wInput), readNum(hInput)); };
    wInput?.addEventListener('change', onDimChange);
    hInput?.addEventListener('change', onDimChange);
    root.querySelector('button[data-action="rotate"]')?.addEventListener('click', () => this.rotateDimensions());

    const scaleInput = root.querySelector('input[data-control="scale"]');
    scaleInput?.addEventListener('input', () => this.setScale(readNum(scaleInput)));
    scaleInput?.addEventListener('change', () => this.setScale(readNum(scaleInput)));
    root.querySelector('button[data-action="sweep"]')?.addEventListener('click', () => this.runSweep());
  }
}
