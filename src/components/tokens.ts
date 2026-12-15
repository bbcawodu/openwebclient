/**
 * Canonical CSS custom-property design tokens for all 47 `sbc-*` Web Components.
 * Consuming applications can override any `--sbc-*` custom property on `:root`
 * or any container element to re-theme components without touching Shadow DOM.
 */
export const SBC_DESIGN_TOKENS = Object.freeze({
  surface: 'var(--sbc-surface, #0f172a)',
  surfaceDeep: 'var(--sbc-surface-deep, #020617)',
  surfaceAlt: 'var(--sbc-surface-alt, #1e293b)',
  border: 'var(--sbc-border, #334155)',
  borderStrong: 'var(--sbc-border-strong, #475569)',
  text: 'var(--sbc-text, #f8fafc)',
  textSecondary: 'var(--sbc-text-secondary, #cbd5e1)',
  textMuted: 'var(--sbc-text-muted, #94a3b8)',
  primary: 'var(--sbc-primary, #2563eb)',
  accent: 'var(--sbc-accent, #38bdf8)',
  accentSoft: 'var(--sbc-accent-soft, #7dd3fc)',
  danger: 'var(--sbc-danger, #dc2626)',
  warn: 'var(--sbc-warn, #f59e0b)',
  fontSans: 'var(--sbc-font-sans, system-ui, -apple-system, sans-serif)',
  fontMono: 'var(--sbc-font-mono, ui-monospace, SFMono-Regular, monospace)',
  radiusSm: 'var(--sbc-radius-sm, 6px)',
  radiusMd: 'var(--sbc-radius-md, 10px)',
});

export function renderDesignTokenCssBlock(): string {
  return `:host {
  --sbc-surface: #0f172a;
  --sbc-surface-deep: #020617;
  --sbc-surface-alt: #1e293b;
  --sbc-border: #334155;
  --sbc-border-strong: #475569;
  --sbc-text: #f8fafc;
  --sbc-text-secondary: #cbd5e1;
  --sbc-text-muted: #94a3b8;
  --sbc-primary: #2563eb;
  --sbc-accent: #38bdf8;
  --sbc-accent-soft: #7dd3fc;
  --sbc-danger: #dc2626;
  --sbc-warn: #f59e0b;
  --sbc-font-sans: system-ui, -apple-system, sans-serif;
  --sbc-font-mono: ui-monospace, SFMono-Regular, monospace;
  --sbc-radius-sm: 6px;
  --sbc-radius-md: 10px;
}`;
}
