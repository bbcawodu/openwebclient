/** DI translation callback resolved by `tComponent`. */
export type ComponentTranslator = (key: string, params?: Record<string, string | number>) => string;

let activeTranslator: ComponentTranslator | null = null;

/** Registers an app-level i18n translator for all `<sbc-*>` Web Components. */
export function setComponentTranslator(translator: ComponentTranslator | null): void {
  activeTranslator = translator;
}

/** Resolves a localized UI string via the registered translator, falling back to `fallback`. */
export function tComponent(key: string, fallback: string, params?: Record<string, string | number>): string {
  if (!activeTranslator) return fallback;
  const translated = activeTranslator(key, params);
  return translated && translated !== key ? translated : fallback;
}

/** Escapes HTML special characters for safe interpolation inside Shadow DOM templates. */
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

/** Dispatches a composed, bubbling `CustomEvent` from a Web Component host. */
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
