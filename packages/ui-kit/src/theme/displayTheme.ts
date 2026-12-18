import type { ThemeDocumentLike, ThemeTargetElementLike } from './types.ts';

/** Supported surface polarity modes for `@openwebclient/ui-kit` display themes. */
export type SbcThemeMode = 'dark' | 'light';

/** Minimal persistence contract for display theme storage (SSR- and test-safe). */
export interface DisplayThemeStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Optional runtime dependencies injected into display theme helpers for SSR and tests. */
export interface DisplayThemeRuntimeOptions {
  readonly storage?: DisplayThemeStorageLike | null;
  readonly targetRoot?: ThemeTargetElementLike | null;
  readonly matchMedia?: ((query: string) => { readonly matches: boolean }) | null;
  readonly darkFallbackVariables?: Readonly<Record<string, string>> | null;
}

/** Default `localStorage` key used to persist the user's selected display theme. */
export const DEFAULT_DISPLAY_THEME_STORAGE_KEY = 'openclient-theme';
const DISPLAY_THEME_STYLE_ID = 'sbc-display-theme-sheet';

/** Crisp light-surface CSS custom-property overrides that keep media viewports high-contrast. */
export const LIGHT_THEME_CSS_VARIABLES: Readonly<Record<string, string>> = Object.freeze({
  '--sbc-canvas': '#f8fafc', '--sbc-canvas-gradient': 'linear-gradient(180deg, #f8fafc 0%, #eef2f6 100%)',
  '--sbc-surface': '#ffffff', '--sbc-surface-deep': '#f1f5f9', '--sbc-surface-alt': '#f1f5f9',
  '--sbc-surface-2': '#f1f5f9', '--sbc-surface-elevated': '#f1f5f9', '--sbc-surface-hover': '#e2e8f0',
  '--sbc-surface-glass': 'rgba(255, 255, 255, 0.88)', '--sbc-glass': 'rgba(255, 255, 255, 0.88)',
  '--sbc-text': '#0f172a', '--sbc-text-secondary': '#334155', '--sbc-text-muted': '#475569',
  '--sbc-border': 'rgba(15, 23, 42, 0.12)', '--sbc-border-strong': 'rgba(15, 23, 42, 0.22)',
  '--sbc-border-hover': 'rgba(15, 23, 42, 0.28)', '--sbc-tint-subtle': 'rgba(15, 23, 42, 0.04)',
  '--sbc-tint-hover': 'rgba(15, 23, 42, 0.09)', '--sbc-track-bg': 'rgba(15, 23, 42, 0.14)',
  '--sbc-scrollbar-thumb': 'rgba(15, 23, 42, 0.24)',
  '--sbc-border-accent': '#0f172a', '--sbc-rim': 'inset 0 1px 0 rgba(255, 255, 255, 0.9)',
  '--sbc-specular-top': 'inset 0 1px 0 rgba(255, 255, 255, 0.9)', '--sbc-focus-ring': '#0f172a',
  '--sbc-focus-glow': '0 0 0 2px #0f172a, 0 0 0 4.5px var(--sbc-primary, #e50914)',
  '--sbc-card-shadow': '0 10px 28px rgba(15, 23, 42, 0.1)',
  '--sbc-card-hover-shadow': '0 16px 36px rgba(15, 23, 42, 0.16)',
  '--sbc-hero-shadow': '0 20px 54px rgba(15, 23, 42, 0.16)',
});

/** Light-theme CSS stylesheet rules targeting both document `:root` and Shadow DOM `:host`. */
export const SBC_LIGHT_THEME_CSS: string = `:root[data-theme="light"], :host([data-theme="light"]) {\n  color-scheme: light;\n${Object.entries(LIGHT_THEME_CSS_VARIABLES).map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`;

const normalizeMode = (v: unknown): SbcThemeMode | null => (v === 'light' || v === 'dark' ? v : null);

function resolveStorage(options?: DisplayThemeRuntimeOptions): DisplayThemeStorageLike | null {
  if (options && 'storage' in options) return options.storage ?? null;
  try { return typeof localStorage !== 'undefined' ? localStorage : null; }
  catch (err) { return err ? null : null; }
}

function resolveRoot(options?: DisplayThemeRuntimeOptions): ThemeTargetElementLike | null {
  if (options && 'targetRoot' in options) return options.targetRoot ?? null;
  return typeof document !== 'undefined' ? document.documentElement : null;
}

function ensureDisplaySheet(doc: ThemeDocumentLike | null | undefined): void {
  if (!doc?.createElement || !doc.head?.appendChild) return;

  const existing = doc.getElementById?.(DISPLAY_THEME_STYLE_ID) ?? null;
  if (existing) { existing.textContent = SBC_LIGHT_THEME_CSS; return; }

  const created = doc.createElement('style');
  created.id = DISPLAY_THEME_STYLE_ID;
  created.textContent = SBC_LIGHT_THEME_CSS;
  const append = doc.head.appendChild as (node: unknown) => unknown;
  append.call(doc.head, created);
}

/** Resolves the initial display theme from persisted storage, falling back to `prefers-color-scheme`. */
export function resolveInitialTheme(
  storageKey = DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  options?: DisplayThemeRuntimeOptions,
): SbcThemeMode {
  const storage = resolveStorage(options);
  if (storage) {
    try {
      const saved = normalizeMode(storage.getItem(storageKey));
      if (saved) return saved;
    } catch (err) {
      if (!err) return 'dark';
    }
  }

  const mm = options && 'matchMedia' in options
    ? options.matchMedia
    : (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia.bind(window) : null);
  return mm?.('(prefers-color-scheme: light)')?.matches ? 'light' : 'dark';
}

/** Applies a `'dark' | 'light'` display theme to `:root`, syncs CSS tokens, and persists to storage. */
export function applyDisplayTheme(
  theme: SbcThemeMode,
  storageKey = DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  options?: DisplayThemeRuntimeOptions,
): SbcThemeMode {
  const mode: SbcThemeMode = theme === 'light' ? 'light' : 'dark';
  const root = resolveRoot(options);
  const storage = resolveStorage(options);

  if (root) {
    root.setAttribute?.('data-theme', mode);
    root.style?.setProperty?.('color-scheme', mode);

    const entries = Object.entries(LIGHT_THEME_CSS_VARIABLES);
    for (const [key, lightValue] of entries) {
      if (mode === 'light') root.style?.setProperty?.(key, lightValue);
      else if (options?.darkFallbackVariables?.[key] !== undefined) root.style?.setProperty?.(key, options.darkFallbackVariables[key]);
      else root.style?.removeProperty?.(key);
    }

    const doc = root.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
    ensureDisplaySheet(doc);
  }

  if (storage) {
    try { storage.setItem(storageKey, mode); }
    catch (err) { return err ? mode : mode; }
  }

  return mode;
}

/** Flips the active display theme between `'dark'` and `'light'`, applies it, and returns the new mode. */
export function toggleTheme(
  storageKey = DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  options?: DisplayThemeRuntimeOptions,
): SbcThemeMode {
  const root = resolveRoot(options);
  const current = normalizeMode(root?.getAttribute?.('data-theme')) ?? resolveInitialTheme(storageKey, options);

  return applyDisplayTheme(current === 'light' ? 'dark' : 'light', storageKey, options);
}
