import { emitComponentEvent, escapeHtml } from '../domUtils.ts';
import { PatchableElement } from '../patchableElement.ts';
import { SBC_INTERACTIVE_CSS } from '../tokens.ts';

/** Event detail emitted by `<sbc-slider>` on `sbc-slider-input` and `sbc-slider-change`. */
export interface SbcSliderEventDetail {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly ratio: number;
}

const SLIDER_STYLES = `${SBC_INTERACTIVE_CSS}
:host{display:block;width:100%;font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);color:var(--sbc-text,#f5f7fa)}
.wrap{display:grid;gap:.28rem}
.head{display:flex;align-items:center;justify-content:space-between;gap:.5rem;font-size:.76rem;color:var(--sbc-text-secondary,#cbd2dc)}
.head[hidden]{display:none}
.label{font-weight:600}
.readout{font-family:var(--sbc-font-mono,ui-monospace,monospace);font-variant-numeric:tabular-nums;font-weight:700;color:var(--sbc-text,#f5f7fa)}
input[type="range"]{width:100%;min-height:var(--sbc-hit-target-min,40px);margin:0;cursor:pointer;touch-action:pan-y;accent-color:var(--sbc-primary,#e50914)}
input[type="range"]:disabled{opacity:.48;cursor:not-allowed}
`;

function parseFinite(raw: unknown, fallback: number): number {
  if (raw === null || raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Hardened mount-once range slider (`<sbc-slider>`):
 * guarantees >= 40px touch hit target, `touch-action: pan-y`, `Number.isFinite` zero-safe parsing,
 * non-clobbering active-drag sync, and dual `input` + `change` event emission.
 */
export class SbcSlider extends PatchableElement {
  static get observedAttributes(): string[] {
    return ['min', 'max', 'step', 'value', 'label', 'unit', 'disabled', 'aria-label'];
  }

  private _min = 0;
  private _max = 100;
  private _step = 1;
  private _value = 0;
  private _label = '';
  private _unit = '';
  private _disabled = false;
  private _ariaLabel = 'Range slider';

  get min(): number { return this._min; }
  set min(v: number) { this._min = parseFinite(v, 0); this.syncDom(); }
  get max(): number { return this._max; }
  set max(v: number) { this._max = parseFinite(v, 100); this.syncDom(); }
  get step(): number { return this._step; }
  set step(v: number) { const n = parseFinite(v, 1); this._step = n > 0 ? n : 1; this.syncDom(); }
  get value(): number { return this._value; }
  set value(v: number) { this._value = this.clamp(parseFinite(v, this._min)); this.syncDom(); }
  get label(): string { return this._label; }
  set label(v: string) { this._label = String(v ?? ''); this.syncDom(); }
  get unit(): string { return this._unit; }
  set unit(v: string) { this._unit = String(v ?? ''); this.syncDom(); }
  get disabled(): boolean { return this._disabled; }
  set disabled(v: boolean) { this._disabled = Boolean(v); this.syncDom(); }

  attributeChangedCallback(name: string, _oldVal: string | null, newVal: string | null): void {
    if (name === 'min') this._min = parseFinite(newVal, 0);
    else if (name === 'max') this._max = parseFinite(newVal, 100);
    else if (name === 'step') { const n = parseFinite(newVal, 1); this._step = n > 0 ? n : 1; }
    else if (name === 'value') this._value = this.clamp(parseFinite(newVal, this._min));

    if (name === 'label') this._label = newVal ?? '';
    else if (name === 'unit') this._unit = newVal ?? '';
    else if (name === 'disabled') this._disabled = newVal !== null && newVal !== 'false';
    else if (name === 'aria-label') this._ariaLabel = (newVal ?? '').trim() || 'Range slider';

    this.syncDom();
  }

  connectedCallback(): void {
    this._min = parseFinite(this.getAttribute?.('min'), this._min);
    this._max = parseFinite(this.getAttribute?.('max'), this._max);
    const stepAttr = parseFinite(this.getAttribute?.('step'), this._step);
    this._step = stepAttr > 0 ? stepAttr : 1;
    this._value = this.clamp(parseFinite(this.getAttribute?.('value'), this._value));

    this._label = this.getAttribute?.('label') ?? this._label;
    this._unit = this.getAttribute?.('unit') ?? this._unit;
    this._disabled = this.hasAttribute?.('disabled') ?? this._disabled;
    this._ariaLabel = this.getAttribute?.('aria-label') || this._label || this._ariaLabel;

    this.syncDom();
  }

  private clamp(n: number): number {
    const hi = Math.max(this._min, this._max);
    return Math.min(hi, Math.max(this._min, n));
  }

  private formatReadout(): string {
    const decimals = this._step < 1 ? Math.min(4, (String(this._step).split('.')[1] ?? '').length) : 0;
    const numStr = decimals > 0 ? this._value.toFixed(decimals) : String(this._value);
    return this._unit ? `${numStr}${this._unit}` : numStr;
  }

  private buildDetail(): SbcSliderEventDetail {
    const span = this._max - this._min;
    const ratio = span > 0 ? (this._value - this._min) / span : 0;
    return { value: this._value, min: this._min, max: this._max, ratio };
  }

  private syncDom(): void {
    const root = this.mountOnce(
      SLIDER_STYLES,
      `<div class="wrap"><div class="head" data-bind="head"><span class="label" data-bind="label"></span><span class="readout" data-bind="readout"></span></div><input type="range" data-bind="input" aria-label="${escapeHtml(this._ariaLabel)}" /></div>`,
      (sr) => {
        const input = sr.querySelector<HTMLInputElement>('input[data-bind="input"]');
        if (!input) return;

        const handle = (eventName: 'sbc-slider-input' | 'sbc-slider-change'): void => {
          const parsed = parseFinite(input.value, this._value);
          this._value = this.clamp(parsed);
          this.patchText('[data-bind="readout"]', this.formatReadout());
          emitComponentEvent(this, eventName, { ...this.buildDetail() });
        };

        input.addEventListener('input', () => handle('sbc-slider-input'));
        input.addEventListener('change', () => handle('sbc-slider-change'));
      },
    );
    if (!root) return;

    const head = root.querySelector<HTMLElement>('[data-bind="head"]');
    if (head) head.hidden = !this._label;
    this.patchText('[data-bind="label"]', this._label);
    this.patchText('[data-bind="readout"]', this.formatReadout());

    this.patchAttr('input[data-bind="input"]', 'min', String(this._min));
    this.patchAttr('input[data-bind="input"]', 'max', String(this._max));
    this.patchAttr('input[data-bind="input"]', 'step', String(this._step));
    this.patchAttr('input[data-bind="input"]', 'aria-label', this._label || this._ariaLabel);
    this.patchAttr('input[data-bind="input"]', 'disabled', this._disabled ? '' : null);

    this.patchInputValue('input[data-bind="input"]', String(this._value));
  }
}
