/**
 * Shared plain-TypeScript Web Component primitives.
 * Centralizes SSR/Node-safe HTMLElement fallback, XSS HTML escaping,
 * Shadow DOM access, and bubbling/composed CustomEvent dispatch.
 */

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
