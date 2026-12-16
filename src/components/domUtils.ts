/**
 * Shared plain-TypeScript Web Component primitives.
 * Centralizes SSR/Node-safe HTMLElement fallback with universal `disconnectedCallback`
 * cleanup (AbortController, registered teardowns, and automatic `<video>`/`<audio>` stop),
 * XSS HTML escaping, Shadow DOM access, bubbling/composed CustomEvent dispatch, and
 * dependency-injected component localization (`setComponentTranslator` / `tComponent`).
 */

export type ComponentTranslator = (
  key: string,
  params?: Record<string, string | number>,
) => string;

let activeTranslator: ComponentTranslator | null = null;

export function setComponentTranslator(translator: ComponentTranslator | null): void {
  activeTranslator = translator;
}

export function tComponent(
  key: string,
  fallback: string,
  params?: Record<string, string | number>,
): string {
  if (!activeTranslator) return fallback;
  const translated = activeTranslator(key, params);
  return translated && translated !== key ? translated : fallback;
}

const NativeHtmlElement = (
  typeof HTMLElement !== 'undefined' ? HTMLElement : class {}
) as unknown as { new (): HTMLElement };

/**
 * Base Custom Element inherited by all 60 `sbc-*` components enforcing deterministic
 * teardown on DOM removal (timers, observers, listeners, and active `<video>`/`<audio>`).
 */
export class BaseElement extends NativeHtmlElement {
  private _sbcCleanups: Array<() => void> = [];
  private _sbcAbort: AbortController | null = null;

  protected registerCleanup(fn: () => void): void {
    this._sbcCleanups.push(fn);
  }

  protected getCleanupSignal(): AbortSignal | undefined {
    if (typeof AbortController !== 'function') return undefined;
    if (!this._sbcAbort || this._sbcAbort.signal.aborted) {
      this._sbcAbort = new AbortController();
    }
    return this._sbcAbort.signal;
  }

  protected teardownMediaElements(): void {
    const root = this.shadowRoot;
    if (!root || typeof root.querySelectorAll !== 'function') return;

    const mediaNodes = root.querySelectorAll('video, audio');
    mediaNodes.forEach((node) => {
      const media = node as HTMLMediaElement;
      try {
        media.pause?.();
        media.removeAttribute?.('src');
        if ('src' in media) media.src = '';
        media.load?.();
      } catch {
        // Ignore teardown errors on synthetic test DOM nodes
      }
    });
  }

  disconnectedCallback(): void {
    if (this._sbcAbort) {
      this._sbcAbort.abort();
      this._sbcAbort = null;
    }

    while (this._sbcCleanups.length > 0) {
      const fn = this._sbcCleanups.pop();
      try {
        fn?.();
      } catch {
        // Isolate individual teardown failures so remaining cleanups always run
      }
    }

    this.teardownMediaElements();
    if (this.shadowRoot && typeof this.shadowRoot.innerHTML === 'string') {
      this.shadowRoot.innerHTML = '';
    }
  }
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function ensureShadowRoot(host: HTMLElement | null | undefined): ShadowRoot | null {
  if (!host || typeof host.attachShadow !== 'function') return null;
  return host.shadowRoot || host.attachShadow({ mode: 'open' });
}

export function emitComponentEvent<T extends Record<string, unknown>>(
  host: EventTarget | null | undefined,
  eventName: string,
  detail: T = {} as T,
): void {
  if (!host || typeof host.dispatchEvent !== 'function') return;
  host.dispatchEvent(
    new CustomEvent(eventName, {
      bubbles: true,
      composed: true,
      detail,
    }),
  );
}
