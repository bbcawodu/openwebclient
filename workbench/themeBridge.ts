import {
  applyDisplayTheme,
  applyTheme,
  DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  DEFAULT_THEME_ID,
  resolveInitialTheme,
  toggleTheme,
  type SbcThemeMode,
  type ThemeDefinition,
} from '../src/index.ts';

const SUN_ICON_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
const MOON_ICON_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

function syncThemeToggleButton(buttonEl: HTMLElement | null, mode: SbcThemeMode): void {
  if (!buttonEl) return;

  const isLight = mode === 'light';
  buttonEl.setAttribute('aria-pressed', isLight ? 'true' : 'false');
  buttonEl.setAttribute('title', isLight ? 'Switch to dark theme' : 'Switch to light theme');
  buttonEl.innerHTML = isLight ? MOON_ICON_SVG : SUN_ICON_SVG;
}

/** Initializes the active brand preset and display polarity (respecting `?theme=` and saved preference). */
export function initWorkbenchTheme(): ThemeDefinition {
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const queryTheme = params?.get('theme');
  const displayMode: SbcThemeMode =
    queryTheme === 'light' || queryTheme === 'dark'
      ? queryTheme
      : resolveInitialTheme(DEFAULT_DISPLAY_THEME_STORAGE_KEY);
  const presetId =
    queryTheme && queryTheme !== 'light' && queryTheme !== 'dark' ? queryTheme : DEFAULT_THEME_ID;

  const preset = applyTheme(presetId);
  applyDisplayTheme(displayMode, DEFAULT_DISPLAY_THEME_STORAGE_KEY);
  return preset;
}

/** Wires the monochrome `#theme-toggle` dock button to flip dark <-> light display themes cleanly. */
export function bindWorkbenchThemeToggle(
  buttonEl: HTMLElement | null,
  onChange?: (mode: SbcThemeMode) => void,
): void {
  if (!buttonEl) return;

  const currentAttr = typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') : null;
  const initialMode: SbcThemeMode =
    currentAttr === 'light' || currentAttr === 'dark'
      ? currentAttr
      : resolveInitialTheme(DEFAULT_DISPLAY_THEME_STORAGE_KEY);
  syncThemeToggleButton(buttonEl, initialMode);

  buttonEl.addEventListener('click', () => {
    const next = toggleTheme(DEFAULT_DISPLAY_THEME_STORAGE_KEY);
    syncThemeToggleButton(buttonEl, next);
    onChange?.(next);
  });
}
