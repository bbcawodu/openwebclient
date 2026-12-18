import type {
  SduiAction,
  SduiSectionNode,
  SduiSectionVariant,
  SduiValidationResult,
  SduiVisibilityRule,
} from './types.ts';

/** Current supported SDUI page document schema version. */
export const SUPPORTED_SDUI_SCHEMA_VERSION = 1;

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'innerhtml', 'outerhtml', 'srcdoc', 'dangerouslysetinnerhtml']);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const isBadUrl = (v: string): boolean => /^(?:javascript:|vbscript:|data:text\/html)/i.test(v.replace(/[\u0000-\u0020\u007F]+/g, ''));
const isBadKey = (k: string): boolean => BLOCKED_KEYS.has(k.toLowerCase()) || /^on[a-z]/i.test(k);

function sanitizeValue(v: unknown, depth: number): unknown {
  if (depth > 8 || v === undefined || typeof v === 'function' || typeof v === 'symbol') return undefined;
  if (typeof v === 'string') return isBadUrl(v) ? undefined : v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'boolean' || v === null) return v;
  if (Array.isArray(v)) return v.map((x) => sanitizeValue(x, depth + 1)).filter((x) => x !== undefined);
  return isObj(v) ? sanitizeSduiProps(v, depth + 1) : undefined;
}

/** Strips prototype-pollution keys, `on*` event attributes, raw HTML sinks, and unsafe URLs from SDUI props. */
export function sanitizeSduiProps(raw: Record<string, unknown>, depth = 0): Record<string, unknown> {
  if (!isObj(raw) || depth > 8) return {};

  const out: Record<string, unknown> = {};
  for (const k of Object.keys(raw)) {
    if (isBadKey(k)) continue;
    const clean = sanitizeValue(raw[k], depth + 1);
    if (clean !== undefined) out[k] = clean;
  }

  return out;
}

function parseActions(raw: unknown): Record<string, SduiAction> | undefined {
  if (!isObj(raw)) return undefined;

  const out: Record<string, SduiAction> = {};
  for (const k of Object.keys(raw)) {
    const e = raw[k];
    const type = isObj(e) ? str(e.type) : '';
    if (isBadKey(k) || !type || !isObj(e)) continue;

    out[k] = {
      type,
      ...(typeof e.target === 'string' && !isBadUrl(e.target) ? { target: e.target } : {}),
      ...(isObj(e.payload) ? { payload: sanitizeSduiProps(e.payload) } : {}),
    };
  }

  return out;
}

function parseVisibility(raw: unknown): SduiVisibilityRule | undefined {
  if (!isObj(raw)) return undefined;

  const list = (v: unknown): readonly string[] | undefined =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : undefined;

  return {
    ...(Array.isArray(raw.clientClasses) ? { clientClasses: list(raw.clientClasses) } : {}),
    ...(Array.isArray(raw.excludeClientClasses) ? { excludeClientClasses: list(raw.excludeClientClasses) } : {}),
    ...(Array.isArray(raw.requiredCapabilities) ? { requiredCapabilities: list(raw.requiredCapabilities) } : {}),
    ...(typeof raw.disableOnLowMemory === 'boolean' ? { disableOnLowMemory: raw.disableOnLowMemory } : {}),
  };
}

function parseVariants(raw: unknown): Record<string, SduiSectionVariant> | undefined {
  if (!isObj(raw)) return undefined;

  const out: Record<string, SduiSectionVariant> = {};
  for (const arm of Object.keys(raw)) {
    const v = raw[arm];
    if (isBadKey(arm) || !isObj(v)) continue;

    out[arm] = {
      ...(str(v.componentType) ? { componentType: str(v.componentType) } : {}),
      ...(isObj(v.props) ? { props: sanitizeSduiProps(v.props) } : {}),
      ...(isObj(v.actions) ? { actions: parseActions(v.actions) } : {}),
    };
  }

  return out;
}

function validateSection(raw: unknown, path: string, errors: string[], depth = 0): SduiSectionNode | null {
  if (depth > 4 || !isObj(raw)) {
    errors.push(`${path}: ${depth > 4 ? 'fallback depth > 4' : 'invalid section'}.`);
    return null;
  }

  const id = str(raw.id);
  const componentType = str(raw.componentType);
  if (!id || !componentType) {
    errors.push(`${path}: id and componentType required.`);
    return null;
  }

  const fallbackSection =
    raw.fallbackSection !== undefined
      ? (validateSection(raw.fallbackSection, `${path}.fallbackSection`, errors, depth + 1) ?? undefined)
      : undefined;

  return {
    id,
    componentType,
    ...(isObj(raw.props) ? { props: sanitizeSduiProps(raw.props) } : {}),
    ...(isObj(raw.actions) ? { actions: parseActions(raw.actions) } : {}),
    ...(isObj(raw.visibilityRules) ? { visibilityRules: parseVisibility(raw.visibilityRules) } : {}),
    ...(str(raw.killSwitchKey) ? { killSwitchKey: str(raw.killSwitchKey) } : {}),
    ...(str(raw.experimentKey) ? { experimentKey: str(raw.experimentKey) } : {}),
    ...(isObj(raw.variants) ? { variants: parseVariants(raw.variants) } : {}),
    ...(fallbackSection ? { fallbackSection } : {}),
  };
}

/** Validates and sanitizes an untrusted JSON payload into a typed `SduiPageDocument`. */
export function validateSduiDocument(raw: unknown): SduiValidationResult {
  if (!isObj(raw)) return { ok: false, errors: ['SDUI document must be an object.'] };

  const errors: string[] = [];
  if (raw.schemaVersion !== SUPPORTED_SDUI_SCHEMA_VERSION) errors.push('Unsupported schemaVersion.');

  const layoutId = str(raw.layoutId);
  const etag = str(raw.etag);
  if (!layoutId || !etag) errors.push('layoutId and etag required.');
  if (!Array.isArray(raw.sections)) return { ok: false, errors: [...errors, 'sections must be an array.'] };

  const sections = raw.sections
    .map((item, i) => validateSection(item, `sections[${i}]`, errors))
    .filter((s): s is SduiSectionNode => s !== null);

  if (errors.length > 0) return { ok: false, errors };

  const ttl = typeof raw.ttlSeconds === 'number' && Number.isFinite(raw.ttlSeconds) && raw.ttlSeconds >= 0 ? raw.ttlSeconds : undefined;
  return {
    ok: true,
    document: { schemaVersion: SUPPORTED_SDUI_SCHEMA_VERSION, layoutId, etag, ...(ttl !== undefined ? { ttlSeconds: ttl } : {}), sections },
  };
}
