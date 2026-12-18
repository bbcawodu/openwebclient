<div align="center">

# @openwebclient/ui-kit

**BaseElement/Shadow DOM utilities, RFC-005 Display Matrix & `<sbc-layout-inspector>`, gated ambient preview policy, granular theme/brand engine, design tokens, and 20 `<sbc-*>` Web Components.**

![Version](https://img.shields.io/badge/version-0.1.12-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Building multi-platform UI libraries without React or Vue requires SSR-safe `BaseElement` teardown (so `<video>`, `<img>`, timers, and observers never leak on low-RAM TVs), Shadow-DOM-piercing CSS custom properties, deterministic container-aware Display Matrix inspection, and responsive navigation chrome across Desktop Web, 10-foot Smart TV, and Mobile. `@openwebclient/ui-kit` supplies the foundational DOM layer, theme engine, Display Matrix, ambient preview gate, and 20 reusable `<sbc-*>` components.

- **Package Directory:** `packages/ui-kit/`
- **Dependencies:** `@openwebclient/backend-contract`, `@openwebclient/core`, `@build-once-spa/runtime-base-path`

## Install

```bash
npm install @openwebclient/ui-kit
```

## Subpath Exports

- `@openwebclient/ui-kit/tokens`
- `@openwebclient/ui-kit/theme`
- `@openwebclient/ui-kit/layout`
- `@openwebclient/ui-kit/dom-utils`

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **Shadow DOM** = encapsulated component DOM tree that still inherits `:root` CSS custom properties (`--sbc-*`) · **SSR-Safe `BaseElement`** = falls back to an empty base class in Node when `HTMLElement` is undefined · **Viewport Reclamation** = unloading off-screen image textures via `@openwebclient/core` `ViewportReclaimer` while keeping layout dimensions locked (`0.00` CLS).

### Theme Engine & Device Presentation Options (`@openwebclient/ui-kit/theme`)

| Function / Interface | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `applyTheme` / `resolveTheme` | `themeOrId` | `ThemePresetId \| ThemeDefinition \| string` | `'midnight-cinema'` (`DEFAULT_THEME_ID`) | Built-in presets (`THEME_PRESETS`): `'midnight-cinema'`, `'solar-anime'`, `'golden-wind'`, `'obsidian-sky'`. Unknown string IDs fall back to `'midnight-cinema'`. |
| `ThemeOverrides` | `palette` / `typography` / `shape` / `motion` / `brand` | Partial slice objects | `{}` | Deep-merged per slice via `composeTheme()` without mutating base preset; projects onto `--sbc-*` CSS custom properties and `<style id="sbc-active-theme-sheet">`. |
| `ThemeBrand` | `accentMotif` | `'baroque-gold' \| 'cinema-glow' \| 'minimal'` | Preset default | Written to `data-sbc-motif` on `targetRoot` alongside `data-sbc-theme`. |
| `applyTheme` | `targetRoot` | `ThemeTargetElementLike \| null` | `document.documentElement` (when `document` exists) | Pass `null` in Node/SSR to update in-memory active theme without DOM writes. |
| `applyDeviceTargetPresentation` | `device` | `DevicePresentationContextLike` | **Required** | Sets `data-ui-mode` (`'desktop' \| 'mobile' \| 'tv'`), `data-device-target`, `data-client-class`, and `--sbc-safe-area-inset` (`max(0, safeAreaInsetPx)`). |
| `setComponentTranslator` | `translator` | `ComponentTranslator \| null` | `null` | Global DI i18n lookup `(key, params?) => string`; `tComponent()` returns `fallback` when unset or untranslated. |

### Primary Custom Element Contracts (`<sbc-*>`)

| Tag | Key Properties / Attributes | Dispatched CustomEvents | Default / Notes |
| :--- | :--- | :--- | :--- |
| `<sbc-badge>` | Attrs: `label`, `tone` | — | `tone`: `'info'` (default), `'live'`, `'warn'`, `'danger'`, `'muted'`. |
| `<sbc-button>` | Attrs: `label`, `variant`, `disabled` | `sbc-activate` (`{ label, variant }`) | `label: 'Action'`, `variant: 'primary' \| 'secondary'` (default `'primary'`). |
| `<sbc-confirm-dialog>` | Attrs: `prompt`, `confirm-label`, `cancel-label`, `tone` | `sbc-confirm`, `sbc-cancel` | Accessible confirmation prompt for destructive/account actions. |
| `<sbc-empty-state>` | Attrs: `title`, `message`, `action-label` | `sbc-empty-action` | Renders CTA button only when `action-label` is non-empty. |
| `<sbc-media-card>` | Props: `item` (`MediaCardData \| null`), `previewUrl`, `previewGate` (`AmbientPreviewGateInput \| null`); Attr: `preview-url` | `sbc-card-select`, `sbc-select-item` | Escapes text; on hover/focus mounts muted `playsinline loop preload="metadata"` `<video>` over poster ONLY when `canPlayAmbientPreview()` passes, and tears down `src` + `load()` + removes `<video>` on unhover/blur/disconnect. |
| `<sbc-pagination-bar>` | Attrs: `page`, `total-pages` | `sbc-page-change` | Emits requested page index on previous/next navigation. |
| `<sbc-progress-bar>` | Attrs: `value`, `max`, `label` | — | Computes clamped `0..100` percentage via `computeProgressPercent()`. |
| `<sbc-qr-code>` | Attrs: `value`, `size`, `caption` | — | Renders deterministic vector SVG QR matrix (`@openwebclient/core` `renderQrSvg`). |
| `<sbc-spinner>` | Attrs: `label`, `size` | — | Accessible loading indicator with ARIA status label. |
| `<sbc-side-nav>` | Props: `items`, `activePath`, `layout`, `collapsible`, `menuOpen`; Methods: `openMenu()`, `closeMenu()`, `toggleMenu()` | `sbc-navigate`, `sbc-nav-toggle` | `layout`: `'sidebar'` (default), `'top-bar'` (5 primary items + overflow), `'rail'` (TV 64px), `'drawer'` (tablet/mobile), `'bottom-bar'` (mobile compact 5-tab bar); `activePath: '/'`. |
| `<sbc-modal>` | Attrs: `open`, `heading`, `body`, `confirm-label`, `cancel-label` | `sbc-modal-action` | Dialog surface toggling visibility from `open` attribute. |
| `<sbc-responsive-image>` | Attrs: `src`, `alt`, `sizes`, `aspect-ratio`, `reclaim-offscreen`; Prop: `source` (`ResponsiveImageSource`) | — | Builds `srcset` via `buildSrcSet()` and optionally reclaims off-screen textures via `ViewportReclaimer`. |
| `<sbc-cold-start-banner>` | Attrs: `heading`, `summary`, `cta-label`; Props: `steps`, `glossary`, `collapsed` | `sbc-cold-start-run`, `sbc-cold-start-step`, `sbc-cold-start-toggle` | Reusable `< 30s` onboarding & plain-language glossary banner primitive. |
| `<sbc-before-after-card>` | Prop: `contrast` (`BeforeAfterContrast`) | — | Side-by-side status-quo vs. target delta card primitive. |
| `<sbc-audit-trace-panel>` | Attrs: `heading`, `empty-message`; Prop: `entries` (`AuditTraceEntry[]`) | `sbc-audit-clear` | Live `ALLOW`/`DENY` policy and telemetry trace inspector. |
| `<sbc-devtools-overlay>` | Props: `snapshot` (incl. `layoutControl`), `open`, `compact` | `sbc-devtools-toggle`, `sbc-devtools-flag-toggle`, `sbc-devtools-layout-strict-change`, `sbc-devtools-layout-mode-change`, `sbc-devtools-layout-scale-change` | Progressive-disclosure telemetry, feature-flag, Display Matrix `strictBinding` & `0 -> 1` dogfood scale drawer. |
| `<sbc-layout-inspector>` | Props: `controller` (`ContainerDisplayMatrixController \| null`), `targetElement`, `open`, `syncUrl`; Methods: `attachController()`, `setStrictBinding()`, `applyPreset()`, `applyDimensions()`, `rotateDimensions()`, `setScale()`, `runSweep()` | `sbc-layout-inspector-toggle`, `sbc-layout-inspector-change`, `sbc-layout-inspector-preset`, `sbc-layout-inspector-sweep` | 4-control progressive-disclosure RFC-005 Display Matrix inspector: (1) `Strict Binding (Auto)` flag, (2) 7 real `DeviceContext` presets (`Mobile 390×844 Touch` through `TV 1080p D-Pad`), (3) numeric `W × H` + `⇄ Rotate` + `0→1` scrub bar (`320\|640\|1024\|1440\|1920`), (4) live readout (`mode`, `navChrome`, `gridColumns`, `heroDensity`, `strictBinding`, `Box Leaks`) + 1-click `Run 0→1 Sweep` containment audit + shareable `?layout=&layoutScale=&layoutW=&layoutH=` URL sync. |
| `<sbc-notification-center>` | Prop: `notifications` (`NotificationItem[]`) | `sbc-dismiss-notification` | Renders dismissible toast stack. |
| `<sbc-virtual-keyboard>` | — | `sbc-key-press` | 10-foot on-screen keyboard for Smart TVs & game consoles. |
| `<sbc-app-version>` | Method: `loadManifest()` | — | Displays build version/SHA from `version.json` resolved via `@build-once-spa/runtime-base-path`. |

### Deterministic Container-Aware Display Matrix (`@openwebclient/ui-kit/layout`)

Derives layout chrome, grid columns, spacing density, hero height clamping, and minimum hit targets deterministically from `(DeviceContext, ContainerDimensions)` rather than ad-hoc media queries—with a toggleable `strictBinding` feature flag and a continuous `0 -> 1` dogfooding scale (`320px -> 1920px`).

| Mode (`DisplayLayoutMode`) | Trigger (`DeviceContext × ContainerDimensions`) | `navChrome` | `gridColumns` | `density` | `heroDensity` | `diagramMode` | `minHitTargetPx` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `mobile-compact` | Non-TV, `width < 640px` | `bottom-bar` | `1` | `compact` | `compact` | `stacked` | `44` |
| `mobile-landscape` | Non-TV, `width < 900px` & `0 < height < 520px` | `top-bar-drawer` | `2` | `compact` | `compact` | `horizontal` | `40` |
| `tablet-split` | Non-TV, `640px..1023px` | `top-bar-drawer` | `2` | `comfortable` | `standard` | `horizontal` | `44` |
| `desktop-standard` | Non-TV, `1024px..1439px` | `top-bar` | `3` | `comfortable` | `standard` | `horizontal` | `40` |
| `desktop-wide` | Non-TV, `width >= 1440px` | `top-bar` | `4` | `spacious` | `cinema` | `horizontal` | `40` |
| `tv-compact` | `tv`/`console`/`dpad`, `width < 1280px` | `collapsed-rail` | `3` | `comfortable` | `standard` | `horizontal` | `48` |
| `tv-10ft` | `tv`/`console`/`dpad`, `width >= 1280px` | `collapsed-rail` | `4` (`5` at `>= 1920px`) | `spacious` | `cinema` | `horizontal` | `48` |

> **Short-Height Clamp:** Any resolved mode with `0 < containerHeight < 520` automatically clamps `heroDensity` to `'compact'`.

| API / Symbol | Signature / Attributes | Semantics & Precedence |
| :--- | :--- | :--- |
| `resolveDisplayLayout` | `(device, dimensions, override?) => ResolvedDisplayLayout` | Deterministic precedence: explicit `strictBinding: true` (automatic matrix, ignores overrides) > `overrideMode` (`api`) > `overrideDimensions` (`api`) > `overrideScale` (`scale`) > `?layout=<mode>` (`query`) > `?layoutW=&layoutH=` (`query`) > `?layoutScale=<0..1>` (`query`) > `?layout=auto` / automatic `(device, dimensions)` (`strictBinding: true`, `overrideSource: 'none'`). |
| `parseLayoutQueryOverride` / `parseLayoutScaleQuery` / `parseLayoutDimensionsQuery` | `(search) => DisplayLayoutMode \| 'auto' \| null` / `number \| null` / `ContainerDimensions \| null` | Parses `?layout=<mode\|auto>`, clamped `?layoutScale=<0..1>`, and explicit `?layoutW=<px>&layoutH=<px>` from URL query strings. |
| `DEFAULT_SCALE_RANGE` / `scaleToContainerWidth` / `containerWidthToScale` / `sampleContinuousScaleSteps` | `{ minWidth: 320, maxWidth: 1920 }`, `(scale01, range?) => number`, `(widthPx, range?) => number`, `(steps = 11, range?) => ReadonlyArray<{ scale, width }>` | Pure continuous `0 -> 1` dogfooding scale math spanning `320px <-> 1920px` for live sliders and automated 11-step E2E breakpoint sweeps. |
| `bindContainerDisplayMatrix` | `(containerEl, deviceContext, options?) => ContainerDisplayMatrixController` | Observes `containerEl` via `ResizeObserver` (`window.resize` fallback), stamps `data-layout-mode`, `data-nav-chrome`, `data-density`, `data-hero-density`, `data-diagram-mode`, `data-layout-strict="true\|false"`, `data-layout-override="true\|false"`, `data-layout-scale`, and CSS custom properties `--sbc-grid-cols` & `--sbc-min-hit-target`. Exposes `getLayout()`, `setStrictBinding(enabled)`, `setOverrideMode(mode)`, `setOverrideScale(scale01)`, `setOverrideDimensions(dims)`, `setDeviceContext(device)`, `refresh()`, and zero-leak `disconnect()`. |

### Gated Muted Ambient Video Preview Policy (`canPlayAmbientPreview`)

| Symbol | Signature / Input | Default / Behavior |
| :--- | :--- | :--- |
| `canPlayAmbientPreview` | `({ reducedMotion?, lowMemoryMode?, saveData?, clientClass?, targetId?, maxMemoryMb? }) => boolean` | Pure policy gate returning `false` whenever `reducedMotion === true`, `lowMemoryMode === true`, `saveData === true`, `maxMemoryMb <= 1024`, or `clientClass` is `'smart-tv'`/`'tv'` without explicit `lowMemoryMode: false`. |
| `detectRuntimeAmbientPreviewGate` | `(overrides?: AmbientPreviewGateInput) => AmbientPreviewGateInput` | Merges live browser `matchMedia('(prefers-reduced-motion: reduce)')` and `navigator.connection?.saveData` with caller overrides safely in browser & SSR/Node runtimes. |
| `teardownAmbientVideo` | `(root, selector = 'video') => number` | Deterministically calls `pause()`, `removeAttribute('src')`, clears `src = ''`, flushes decoder buffers via `load()`, and invokes `remove()` on every matched `<video>` node (`0` leaked decoders). |

### Resolution Precedence & Failure Modes

- **Theme Slice Precedence (`composeTheme`):** Explicit `overrides.<slice>` fields > selected `THEME_PRESETS[themeOrId]` > `MIDNIGHT_CINEMA_THEME` (`'midnight-cinema'`). Under `@media (prefers-reduced-motion: reduce)`, `--sbc-duration-*` collapses to `1ms`, `--sbc-hover-lift` to `0px`, and `--sbc-hover-scale` to `1`.
- **UI Mode Resolution (`resolveDeviceUiMode`):** `clientClass` in `['smart-tv', 'console']` → `'tv'` > `supportsTouch && !supportsPointer` or `targetId === 'mobile-web'` → `'mobile'` > `'desktop'`.
- **Universal Teardown (`BaseElement.disconnectedCallback`):** Automatically runs registered cleanups, disconnects observers, clears timers, aborts `getCleanupSignal()`, strips `<video>`/`<audio>` `TextTrack` cues, pauses and clears `src` + calls `load()`, clears `<img>` textures, and decrements `getComponentMemoryStats().mountedCount`.
- **Real-Time Component Kill-Switches (`setComponentFeatureFlags` + `BaseElement`):** Register `FeatureFlags` + `EventBus` via `setComponentFeatureFlags(flags, eventBus)` and set `kill-switch-key="<flag>"` (or static `killSwitchKey`) on any `<sbc-*>` element. Flipping the flag to `false` immediately sets `hidden = true` + `data-killed="true"`, runs `teardownMediaElements()`, emits `sbc-component-killed`, and invokes `onKillSwitchChange(killed)` with zero page reload.
- **XSS & URL Safety:** All string interpolations pass through `escapeHtml()`, and CSS background URLs pass through `sanitizeCssUrl()`.

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/ui-kit`.

- **Higher-Level UI Packages:** [`@openwebclient/ui-player` →](../ui-player/README.md) · [`@openwebclient/ui-catalog` →](../ui-catalog/README.md) · [`@openwebclient/ui-ecosystem` →](../ui-ecosystem/README.md)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Architecture Overview →](../../docs/architecture.md) · [Visual Demo →](../../DEMO.md)
