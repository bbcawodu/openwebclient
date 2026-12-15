/**
 * Shared plain-TypeScript Web Component primitives.
 * Centralizes SSR/Node-safe HTMLElement fallback, XSS HTML escaping,
 * Shadow DOM access, bubbling/composed CustomEvent dispatch, and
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

export const BaseElement = (
  typeof HTMLElement !== 'undefined' ? HTMLElement : class {}
) as unknown as { new (): HTMLElement };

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
