import { sanitizeSduiProps } from '@openwebclient/core';
import type { SduiAction, SduiResolvedSection } from '@openwebclient/core';

/** Strict Custom Element tag allowlist pattern preventing arbitrary HTML/script tag creation. */
export const SAFE_SDUI_TAG_PATTERN = /^sbc-[a-z0-9-]+$/;

/** Default allowlist mapping canonical SDUI `componentType` names and direct `sbc-*` tags to safe Custom Elements. */
export const DEFAULT_SDUI_TAG_ALLOWLIST: Readonly<Record<string, string>> = Object.freeze({
  hero: 'sbc-hero',
  'hero-banner': 'sbc-hero',
  carousel: 'sbc-carousel',
  'continue-watching': 'sbc-carousel',
  'recycler-rail': 'sbc-recycler-rail',
  search: 'sbc-search-view',
  banner: 'sbc-cold-start-banner',
  'live-badge': 'sbc-live-badge',
  card: 'sbc-media-card',
  'trailer-preview': 'sbc-trailer-preview',
  'release-calendar': 'sbc-release-calendar',
  'custom-lists': 'sbc-custom-lists',
  'filter-bar': 'sbc-catalog-filter-bar',
  'empty-state': 'sbc-empty-state',
  'sbc-hero': 'sbc-hero',
  'sbc-carousel': 'sbc-carousel',
  'sbc-recycler-rail': 'sbc-recycler-rail',
  'sbc-search-view': 'sbc-search-view',
  'sbc-cold-start-banner': 'sbc-cold-start-banner',
  'sbc-live-badge': 'sbc-live-badge',
  'sbc-media-card': 'sbc-media-card',
  'sbc-trailer-preview': 'sbc-trailer-preview',
  'sbc-release-calendar': 'sbc-release-calendar',
  'sbc-custom-lists': 'sbc-custom-lists',
  'sbc-catalog-filter-bar': 'sbc-catalog-filter-bar',
  'sbc-empty-state': 'sbc-empty-state',
});

/** Child CustomEvent names forwarded as normalized `sbc-sdui-action` events when section actions are declared. */
export const SDUI_FORWARDED_EVENTS: readonly string[] = Object.freeze([
  'sbc-hero-action',
  'sbc-select-item',
  'sbc-search',
  'sbc-calendar-action',
  'sbc-custom-list-action',
  'sbc-catalog-filter',
  'sbc-action',
]);

/** Stylesheet for `<sbc-sdui-page>` vertical section stack and 10-foot LRUD focus boundaries. */
export const SDUI_PAGE_STYLES = `
:host{display:block;max-width:100%}
.sdui-page{display:flex;flex-direction:column;gap:var(--sbc-space-xl,1.75rem);color:var(--sbc-text,#f5f7fa);font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif)}
.sdui-section{display:block;min-width:0;scroll-margin-top:var(--sbc-space-lg,1.25rem)}
`;

const SAFE_ATTR_KEY_PATTERN = /^[a-z][a-z0-9-]*$/i;

/** Filters an optional custom tag allowlist so only safe `sbc-*` Custom Element tags can ever be created. */
export function buildSafeSduiTagAllowlist(
  custom?: Readonly<Record<string, string>> | null,
): Readonly<Record<string, string>> {
  if (!custom) return DEFAULT_SDUI_TAG_ALLOWLIST;

  const filtered: Record<string, string> = {};
  for (const [key, rawTag] of Object.entries(custom)) {
    const cleanKey = key.trim();
    const cleanTag = typeof rawTag === 'string' ? rawTag.trim().toLowerCase() : '';
    if (cleanKey && SAFE_SDUI_TAG_PATTERN.test(cleanTag)) {
      filtered[cleanKey] = cleanTag;
    }
  }

  return Object.freeze(filtered);
}

/** Applies sanitized SDUI props safely to a mounted Custom Element without touching raw HTML or event sinks. */
export function applySanitizedPropsToElement(
  target: Element,
  props: Readonly<Record<string, unknown>>,
): void {
  const safeProps = sanitizeSduiProps({ ...props });

  for (const [key, value] of Object.entries(safeProps)) {
    Reflect.set(target, key, value);

    if (!SAFE_ATTR_KEY_PATTERN.test(key) || typeof target.setAttribute !== 'function') continue;

    if (typeof value === 'string' || typeof value === 'number') {
      target.setAttribute(key, String(value));
    } else if (value === true) {
      target.setAttribute(key, '');
    }
  }
}

/** Resolves the primary SDUI action matching a forwarded child component event detail. */
export function matchSectionAction(
  section: SduiResolvedSection,
  eventDetail: unknown,
): { readonly actionKey: string; readonly action: SduiAction } | null {
  const entries = Object.entries(section.actions);
  if (entries.length === 0) return null;

  const requestedKey =
    typeof eventDetail === 'object' && eventDetail !== null && 'action' in eventDetail
      ? String((eventDetail as { action?: unknown }).action ?? '')
      : '';

  if (requestedKey && section.actions[requestedKey]) {
    return { actionKey: requestedKey, action: section.actions[requestedKey]! };
  }

  const [firstKey, firstAction] = entries[0]!;
  return { actionKey: firstKey, action: firstAction };
}
