/** Shared SSR-safe Web Component primitives, deterministic teardown, kill-switches, and DI localization. */
import {
  emitComponentEvent,
  escapeHtml,
  sanitizeCssUrl,
  setComponentTranslator,
  tComponent,
  type ComponentTranslator,
} from './htmlHelpers.ts';
import {
  bindComponentKillSwitch,
  isComponentKilled,
  setComponentFeatureFlags,
  type ComponentFeatureFlagsLike,
  type ComponentFlagBusLike,
} from './killSwitch.ts';
import {
  bindRovingFocusRow,
  isEditableEventTarget,
  isNativeArrowControl,
  resolveEventOrigin,
  trapModalFocusKeyDown,
  type ComposedEventLike,
  type RovingFocusOptions,
} from './interactionUtils.ts';

export { emitComponentEvent, escapeHtml, sanitizeCssUrl, setComponentTranslator, tComponent, type ComponentTranslator };
export {
  bindRovingFocusRow,
  isEditableEventTarget,
  isNativeArrowControl,
  resolveEventOrigin,
  trapModalFocusKeyDown,
  type ComposedEventLike,
  type RovingFocusOptions,
};
export {
  bindComponentKillSwitch,
  isComponentKilled,
  setComponentFeatureFlags,
  type ComponentFeatureFlagsLike,
  type ComponentFlagBusLike,
};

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
 * Base Custom Element inherited by all `<sbc-*>` components enforcing deterministic
 * teardown, live feature-flag kill-switches, and zero-leak media cleanup.
 */
export class BaseElement extends NativeHtmlElement {
  static killSwitchKey?: string;
  private _sbcCleanups: Array<() => void> = [];
  private _sbcAbort: AbortController | null = null;
  private _sbcMounted = false;
  private _sbcKilled = false;

  protected registerCleanup(fn: () => void): void { this._sbcCleanups.push(fn); }
  protected registerObserver(observer: { disconnect(): void }): void { this.registerCleanup(() => observer.disconnect()); }
  protected registerTimer(timerId: ReturnType<typeof setTimeout>): void { this.registerCleanup(() => clearTimeout(timerId)); }

  protected getCleanupSignal(): AbortSignal | undefined {
    if (typeof AbortController !== 'function') return undefined;
    if (!this._sbcAbort || this._sbcAbort.signal.aborted) this._sbcAbort = new AbortController();
    return this._sbcAbort.signal;
  }

  /** Returns the active kill-switch flag key from `kill-switch-key` attribute or static `killSwitchKey`. */
  getKillSwitchKey(): string | null {
    const attrKey = typeof this.getAttribute === 'function' ? this.getAttribute('kill-switch-key') : null;
    const ctorKey = (this.constructor as { killSwitchKey?: string }).killSwitchKey ?? null;
    return (attrKey || ctorKey || '').trim() || null;
  }

  /** Returns true when this component is currently suppressed by a live remote kill-switch. */
  isKilled(): boolean { return this._sbcKilled; }

  /** Optional subclass hook invoked whenever a live kill-switch toggles this component. */
  protected onKillSwitchChange(_killed: boolean): void {}

  private _applyKillSwitchState(killed: boolean, key: string): void {
    this._sbcKilled = killed;
    try { this.hidden = killed; } catch { /* ignore synthetic test host */ }
    if (typeof this.setAttribute === 'function' && typeof this.removeAttribute === 'function') {
      if (killed) this.setAttribute('data-killed', 'true');
      else this.removeAttribute('data-killed');
    }

    if (killed) {
      this.teardownMediaElements();
      emitComponentEvent(this, 'sbc-component-killed', { key });
    }
    this.onKillSwitchChange(killed);
  }

  /** Idempotently marks this element active in live residency counters and binds any kill-switch. */
  markMounted(): void {
    if (this._sbcMounted) return;
    this._sbcMounted = true;
    memoryCounters.mountedCount += 1;
    memoryCounters.totalMounts += 1;

    const key = this.getKillSwitchKey();
    if (key) {
      this.registerCleanup(bindComponentKillSwitch(key, (killed) => this._applyKillSwitchState(killed, key)));
    }
  }

  protected teardownMediaElements(): void {
    const root = this.shadowRoot;
    if (!root || typeof root.querySelectorAll !== 'function') return;

    root.querySelectorAll('video, audio').forEach((node) => {
      const media = node as HTMLMediaElement;
      try {
        for (const track of Array.from(media.textTracks ?? [])) {
          track.mode = 'disabled';
          if (track.cues && typeof track.removeCue === 'function') {
            for (const cue of Array.from(track.cues)) track.removeCue(cue);
          }
        }
        media.pause?.();
        media.removeAttribute?.('src');
        if ('src' in media) media.src = '';
        media.load?.();
      } catch { /* ignore teardown errors on synthetic test DOM nodes */ }
    });

    root.querySelectorAll('img').forEach((node) => {
      try {
        if ((node.tagName || '').toUpperCase() !== 'IMG') return;
        node.removeAttribute?.('src');
        node.removeAttribute?.('srcset');
      } catch { /* ignore synthetic node cleanup errors */ }
    });
  }

  disconnectedCallback(): void {
    if (this._sbcMounted) {
      this._sbcMounted = false;
      memoryCounters.mountedCount = Math.max(0, memoryCounters.mountedCount - 1);
      memoryCounters.totalUnmounts += 1;
    }

    if (this._sbcAbort) { this._sbcAbort.abort(); this._sbcAbort = null; }
    while (this._sbcCleanups.length > 0) {
      try { this._sbcCleanups.pop()?.(); } catch { /* isolate individual teardown failures */ }
    }

    this.teardownMediaElements();
    if (this.shadowRoot && typeof this.shadowRoot.innerHTML === 'string') this.shadowRoot.innerHTML = '';
  }
}

export function ensureShadowRoot(host: HTMLElement | null | undefined): ShadowRoot | null {
  if (!host || typeof host.attachShadow !== 'function') return null;
  if (host instanceof BaseElement) host.markMounted();
  return host.shadowRoot || host.attachShadow({ mode: 'open' });
}
