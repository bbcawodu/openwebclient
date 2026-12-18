/** Shared SSR-safe Web Component primitives, deterministic teardown, HTML escaping, and DI localization. */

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

/** Live residency counters tracking mounted vs. reclaimed `BaseElement` instances. */
export interface ComponentMemoryStats {
  readonly mountedCount: number;
  readonly totalMounts: number;
  readonly totalUnmounts: number;
}

const memoryCounters = { mountedCount: 0, totalMounts: 0, totalUnmounts: 0 };

export function getComponentMemoryStats(): ComponentMemoryStats {
  return Object.freeze({ ...memoryCounters });
}

export function resetComponentMemoryStats(): void {
  memoryCounters.mountedCount = 0;
  memoryCounters.totalMounts = 0;
  memoryCounters.totalUnmounts = 0;
}

/**
 * Base Custom Element inherited by all 60 `sbc-*` components enforcing deterministic
 * teardown on DOM removal (timers, observers, listeners, `<video>`/`<audio>`, and `<img>` textures).
 */
export class BaseElement extends NativeHtmlElement {
  private _sbcCleanups: Array<() => void> = [];
  private _sbcAbort: AbortController | null = null;
  private _sbcMounted = false;

  protected registerCleanup(fn: () => void): void {
    this._sbcCleanups.push(fn);
  }

  protected registerObserver(observer: { disconnect(): void }): void {
    this.registerCleanup(() => observer.disconnect());
  }

  protected registerTimer(timerId: ReturnType<typeof setTimeout>): void {
    this.registerCleanup(() => clearTimeout(timerId));
  }

  protected getCleanupSignal(): AbortSignal | undefined {
    if (typeof AbortController !== 'function') return undefined;
    if (!this._sbcAbort || this._sbcAbort.signal.aborted) {
      this._sbcAbort = new AbortController();
    }
    return this._sbcAbort.signal;
  }

  /** Idempotently marks this element active in live residency counters. */
  markMounted(): void {
    if (this._sbcMounted) return;
    this._sbcMounted = true;
    memoryCounters.mountedCount += 1;
    memoryCounters.totalMounts += 1;
  }

  protected teardownMediaElements(): void {
    const root = this.shadowRoot;
    if (!root || typeof root.querySelectorAll !== 'function') return;

    root.querySelectorAll('video, audio').forEach((node) => {
      const media = node as HTMLMediaElement;
      try {
        const tracks = media.textTracks ? Array.from(media.textTracks) : [];
        for (const track of tracks) {
          track.mode = 'disabled';
          if (track.cues && typeof track.removeCue === 'function') {
            for (const cue of Array.from(track.cues)) track.removeCue(cue);
          }
        }

        media.pause?.();
        media.removeAttribute?.('src');
        if ('src' in media) media.src = '';
        media.load?.();
      } catch {
        // Ignore teardown errors on synthetic test DOM nodes
      }
    });

    root.querySelectorAll('img').forEach((node) => {
      try {
        if ((node.tagName || '').toUpperCase() !== 'IMG') return;
        node.removeAttribute?.('src');
        node.removeAttribute?.('srcset');
      } catch {
        // Ignore synthetic node cleanup errors
      }
    });
  }

  disconnectedCallback(): void {
    if (this._sbcMounted) {
      this._sbcMounted = false;
      memoryCounters.mountedCount = Math.max(0, memoryCounters.mountedCount - 1);
      memoryCounters.totalUnmounts += 1;
    }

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
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Validates and strips CSS breakout characters from artwork URLs before `url('...')` interpolation. */
export function sanitizeCssUrl(value: unknown): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (!/^(?:https?:\/\/|\/|\.\.?\/|data:image\/(?:png|jpeg|jpg|webp|avif|gif|svg\+xml);)/i.test(raw)) return '';
  return raw.replace(/['"()\\\s]/g, '');
}

export function ensureShadowRoot(host: HTMLElement | null | undefined): ShadowRoot | null {
  if (!host || typeof host.attachShadow !== 'function') return null;
  if (host instanceof BaseElement) host.markMounted();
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
