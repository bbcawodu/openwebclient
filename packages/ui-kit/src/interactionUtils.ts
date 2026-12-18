/** Shared Shadow-DOM-safe keyboard, focus-trap, and roving LRUD primitives for all `sbc-*` components. */

const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'hidden',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
]);

/** Structural event input accepted by Shadow-DOM-safe target inspection helpers. */
export interface ComposedEventLike {
  readonly target?: EventTarget | { tagName?: string; type?: string; isContentEditable?: boolean } | null;
  composedPath?: () => ReadonlyArray<unknown>;
}

/** Resolves the true originating element of a DOM event across Shadow DOM boundaries. */
export function resolveEventOrigin(event: ComposedEventLike | null | undefined): HTMLElement | null {
  if (!event) return null;
  const path = typeof event.composedPath === 'function' ? event.composedPath() : null;
  return ((path && path[0]) || event.target || null) as HTMLElement | null;
}

/** Returns true when a keyboard event originated inside a text-entry control (even inside Shadow DOM). */
export function isEditableEventTarget(event: ComposedEventLike | null | undefined): boolean {
  const el = resolveEventOrigin(event);
  if (!el) return false;

  const tag = el.tagName?.toUpperCase() ?? '';
  if (tag === 'TEXTAREA') return true;
  if (el.isContentEditable) return true;
  if (tag === 'INPUT') {
    const inputType = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(inputType);
  }

  return false;
}

/** Returns true when the event originated inside a `<select>` or `<input type="range">` control. */
export function isNativeArrowControl(event: ComposedEventLike | null | undefined): boolean {
  const el = resolveEventOrigin(event);
  if (!el) return false;

  const tag = el.tagName?.toUpperCase() ?? '';
  if (tag === 'SELECT') return true;
  return tag === 'INPUT' && ((el as HTMLInputElement).type || '').toLowerCase() === 'range';
}

/** Options configuring `bindRovingFocusRow` directional keyboard/LRUD navigation. */
export interface RovingFocusOptions {
  orientation?: 'horizontal' | 'vertical';
  wrap?: boolean;
}

/** Binds roving Arrow/Home/End focus across interactive items inside a container and returns cleanup. */
export function bindRovingFocusRow(
  container: HTMLElement | null | undefined,
  itemSelector: string,
  options: RovingFocusOptions = {},
): () => void {
  if (!container || typeof container.addEventListener !== 'function') return () => {};

  const horizontal = (options.orientation ?? 'horizontal') === 'horizontal';
  const wrap = Boolean(options.wrap);
  const prevKey = horizontal ? 'ArrowLeft' : 'ArrowUp';
  const nextKey = horizontal ? 'ArrowRight' : 'ArrowDown';

  const onKeyDown = (e: Event): void => {
    const kb = e as KeyboardEvent;
    if (kb.defaultPrevented || kb.ctrlKey || kb.metaKey || kb.altKey) return;
    if (kb.key !== prevKey && kb.key !== nextKey && kb.key !== 'Home' && kb.key !== 'End') return;

    const items = Array.from(container.querySelectorAll(itemSelector))
      .map((n) => n as HTMLElement)
      .filter((el) => !(el as HTMLButtonElement).disabled && el.style?.display !== 'none');
    if (items.length === 0) return;

    const origin = resolveEventOrigin(kb);
    const idx = origin ? items.indexOf(origin) : -1;
    if (idx < 0) return;

    let nextIdx = idx;
    if (kb.key === 'Home') nextIdx = 0;
    else if (kb.key === 'End') nextIdx = items.length - 1;
    else if (kb.key === nextKey) nextIdx = idx + 1 < items.length ? idx + 1 : wrap ? 0 : idx;
    else if (kb.key === prevKey) nextIdx = idx - 1 >= 0 ? idx - 1 : wrap ? items.length - 1 : idx;

    if (nextIdx === idx) return;
    kb.preventDefault?.();
    kb.stopPropagation?.();

    const target = items[nextIdx];
    target?.focus?.();
    try {
      target?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    } catch {
      /* ignore non-standard scrollIntoView environments */
    }
  };

  container.addEventListener('keydown', onKeyDown);
  return () => container.removeEventListener('keydown', onKeyDown);
}

/** Traps Tab/Shift+Tab and cycles Left/Right buttons cleanly inside an open modal container. */
export function trapModalFocusKeyDown(container: ParentNode | null | undefined, event: KeyboardEvent): void {
  if (!container) return;
  if (event.key !== 'Tab' && event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

  const focusables = Array.from(container.querySelectorAll('button, input, select, a'))
    .map((n) => n as HTMLElement)
    .filter((el) => !(el as HTMLButtonElement).disabled && el.style?.display !== 'none');
  if (focusables.length === 0) return;

  const origin = resolveEventOrigin(event);
  const idx = origin ? focusables.indexOf(origin) : -1;
  const step = event.key === 'ArrowLeft' || (event.key === 'Tab' && event.shiftKey) ? -1 : 1;
  const nextIdx = idx < 0 ? 0 : (idx + step + focusables.length) % focusables.length;

  event.preventDefault?.();
  event.stopPropagation?.();
  focusables[nextIdx]?.focus?.();
}
