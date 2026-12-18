import { BaseElement, ensureShadowRoot } from './domUtils.ts';

interface ConstructableSheetLike {
  replaceSync(text: string): void;
}

const sheetCache = new Map<string, ConstructableSheetLike>();

function getOrCreateSheet(cssText: string): ConstructableSheetLike | null {
  const Ctor = Reflect.get(globalThis, 'CSSStyleSheet') as (new () => ConstructableSheetLike) | undefined;
  if (typeof Ctor !== 'function') return null;

  const cached = sheetCache.get(cssText);
  if (cached) return cached;

  try {
    const sheet = new Ctor();
    if (typeof sheet.replaceSync !== 'function') return null;
    sheet.replaceSync(cssText);
    sheetCache.set(cssText, sheet);
    return sheet;
  } catch {
    return null;
  }
}

/** Attaches cached constructable CSSStyleSheet to a ShadowRoot with safe inline `<style>` fallback for SSR/legacy runtimes. */
export function applyConstructableStyle(root: ShadowRoot, cssText: string): void {
  const sheet = getOrCreateSheet(cssText);
  if (sheet && Array.isArray(Reflect.get(root, 'adoptedStyleSheets'))) {
    const current = Reflect.get(root, 'adoptedStyleSheets') as ReadonlyArray<unknown>;
    if (!current.includes(sheet)) {
      Reflect.set(root, 'adoptedStyleSheets', [...current, sheet]);
    }
    return;
  }

  const existing = root.querySelector('style[data-sbc-sheet="true"]');
  if (existing) {
    if (existing.textContent !== cssText) existing.textContent = cssText;
    return;
  }

  const doc = root.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
  if (!doc || typeof doc.createElement !== 'function') return;

  const styleEl = doc.createElement('style');
  styleEl.setAttribute('data-sbc-sheet', 'true');
  styleEl.textContent = cssText;
  root.prepend(styleEl);
}

/**
 * Mount-once / patch-in-place Custom Element base preventing destructive `root.innerHTML` wipes
 * that break active `<input type="range">` drags, focus rings, carets, and CSS transitions.
 */
export class PatchableElement extends BaseElement {
  private _sbcDomMounted = false;

  /** Mounts Shadow DOM markup + shared stylesheet strictly once per connected lifecycle. */
  protected mountOnce(
    cssText: string,
    templateHtml: string,
    bind?: (root: ShadowRoot) => void,
  ): ShadowRoot | null {
    const root = ensureShadowRoot(this);
    if (!root) return null;

    if (!this._sbcDomMounted || root.childNodes.length === 0) {
      root.innerHTML = templateHtml;
      applyConstructableStyle(root, cssText);
      this._sbcDomMounted = true;
      bind?.(root);
    }

    return root;
  }

  /** Updates `textContent` of a mounted node without recreating the DOM element. */
  protected patchText(selector: string, text: string): void {
    const el = this.shadowRoot?.querySelector(selector);
    if (el && el.textContent !== text) el.textContent = text;
  }

  /** Updates or removes an attribute on a mounted node in-place. */
  protected patchAttr(selector: string, name: string, value: string | null): void {
    const el = this.shadowRoot?.querySelector(selector);
    if (!el) return;

    if (value === null) el.removeAttribute(name);
    else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  }

  /** Toggles a CSS class on a mounted node in-place. */
  protected patchClass(selector: string, className: string, force: boolean): void {
    const el = this.shadowRoot?.querySelector(selector);
    el?.classList?.toggle(className, force);
  }

  /** Updates an `<input>` value in-place ONLY when the user is not actively focused/dragging it. */
  protected patchInputValue(selector: string, nextValue: string, force = false): void {
    const root = this.shadowRoot;
    const input = root?.querySelector(selector) as HTMLInputElement | null;
    if (!input) return;

    const activeEl = root ? Reflect.get(root, 'activeElement') : null;
    if (!force && activeEl === input) return;

    if (input.value !== nextValue) input.value = nextValue;
  }

  override disconnectedCallback(): void {
    this._sbcDomMounted = false;
    super.disconnectedCallback();
  }
}
