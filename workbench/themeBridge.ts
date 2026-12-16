import {
  applyTheme,
  DEFAULT_THEME_ID,
  type ThemeDefinition,
} from '../src/index.ts';

/** Initializes the active Golden Wind theme (respecting `?theme=` query parameter override). */
export function initWorkbenchTheme(): ThemeDefinition {
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const initialId = params?.get('theme') || DEFAULT_THEME_ID;

  return applyTheme(initialId);
}
