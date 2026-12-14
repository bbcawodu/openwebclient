/**
 * Shared plain-JavaScript Web Component primitives.
 * Centralizes SSR/Node-safe HTMLElement fallback, XSS HTML escaping,
 * Shadow DOM access, and bubbling/composed CustomEvent dispatch.
 */

export const BaseElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function ensureShadowRoot(host) {
  if (!host || typeof host.attachShadow !== 'function') return null;
  return host.shadowRoot || host.attachShadow({ mode: 'open' });
}

export function emitComponentEvent(host, eventName, detail = {}) {
  if (!host || typeof host.dispatchEvent !== 'function') return;
  host.dispatchEvent(
    new CustomEvent(eventName, {
      bubbles: true,
      composed: true,
      detail,
    }),
  );
}
