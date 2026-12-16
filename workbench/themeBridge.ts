import {
  applyTheme,
  DEFAULT_THEME_ID,
  listThemePresets,
  type ThemeDefinition,
} from '../src/index.ts';

/** Initializes the active Golden Wind theme and wires a live `<select>` preset switcher. */
export function initWorkbenchTheme(selectEl: HTMLSelectElement | null): ThemeDefinition {
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const initialId = params?.get('theme') || DEFAULT_THEME_ID;
  const active = applyTheme(initialId);

  if (selectEl) {
    selectEl.innerHTML = listThemePresets()
      .map(
        (preset) =>
          `<option value="${preset.id}"${preset.id === active.id ? ' selected' : ''}>${preset.label}</option>`,
      )
      .join('');
    selectEl.addEventListener('change', () => {
      applyTheme(selectEl.value);
    });
  }

  return active;
}
