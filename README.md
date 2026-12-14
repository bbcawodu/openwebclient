# Shared Browser Client Components (`shared-browser-client-components`)

> **Framework-agnostic, plain-JavaScript, event-based/reactive UI components, unified input (Pointer + Touch + Smart TV LRUD + Gamepad), `DeviceContext` capability contracts, and media playback primitives for Smart TVs, desktop/mobile browsers, and game consoles.**

MIT-licensed, unbranded ("OpenClient") component library with **zero React and zero Vue** dependencies—built on standard ES Modules, `EventTarget`/`CustomEvent`, reactive signals, and Web Components (`sbc-*`).

---

## How This Repo Consumes `build-once-spa-platform` (Zero Re-Implementation)

This repository **never re-implements** runtime base-path resolution, subpath deep-link rewriting, manifest stamping, S3/CloudFront deployment planning, or PR quality contracts. Every operational requirement is consumed directly from [Build-Once-SPA-Platform](https://github.com/bbcawodu/Build-Once-SPA-Platform):

| Platform Requirement | Consumed Package / Workflow | Where Used |
| :--- | :--- | :--- |
| Runtime base-path, subpath stripping, static asset URLs & packaged `file://` TV fallback | `@build-once-spa/runtime-base-path` | `src/core/router.js`, `src/platform/deviceContext.js`, `src/components/primitives.js` |
| Synchronous `<head>` bootstrap & `<base href>` injection for subpath deep links | `@build-once-spa/vite` | `scripts/build-workbench.mjs` |
| `version.json` stamping, split-cache deploy plans, live HTTP + headless browser verification, PR quality gate | `@build-once-spa/deploy-cli` | `scripts/build-workbench.mjs`, `package.json` (`quality:check`, `deploy:plan`) |
| Ephemeral per-PR HTTPS previews & immutable release promotion | `bbcawodu/Build-Once-SPA-Platform/.github/workflows/spa-preview-release.yml@main` | `.github/workflows/preview-release.yml` |

---

## Multi-Client Functional Parity

- **Client Classes Covered (`src/platform/deviceContext.js`):**
  - **General Browsers:** `desktop-web`, `mobile-web` (mouse/pointer, touch, keyboard, responsive safe area)
  - **Smart TVs:** `tizen`, `webos`, `vidaa`, `vizio`, `sky`, `titanos` (remote LRUD, OEM back keycodes `10009`/`461`, low-memory ABR/buffer profiles, packaged `file://` awareness)
  - **Game Consoles:** `playstation`, `xbox` (W3C Gamepad API mapping for D-pad, analog sticks, `Cross/A`, `Circle/B`, `L1/LB`, `R1/RB`, `L2/LT`, `R2/RT`, overscan safe area)
- **Event-Based Reactive Core (`src/core/`):** `createEventBus`, `createSignal`, `createComputed`, `createReactiveStore` (session, profiles, catalog, watchlist, watch history, playhead, up-next, settings, notifications, errors, feature flags), `createClientRouter`, `createI18n` (LTR/RTL), `createErrorManager`, `createFeatureFlags`, `createTelemetryPipeline`, `createAccessibilityAnnouncer`.
- **Media Engine (`src/media/`):** `createPlaybackEngine` (hardware-profile-aware bitrate/buffer/DRM config, skip segments, ad-break seek lock, up-next countdown, keep-alive heartbeat, concurrent stream guard) + `createTrickplayIndex`.
- **Plain-JS Web Components (`src/components/`):** `sbc-button`, `sbc-modal`, `sbc-side-nav`, `sbc-virtual-keyboard`, `sbc-notification-center`, `sbc-app-version`, `sbc-hero`, `sbc-carousel`, `sbc-content-details`, `sbc-search-view`, `sbc-auth-gate` (email/PIN/QR), `sbc-profile-switcher`, `sbc-settings-panel`, `sbc-video-player`.

---

## Quick Start

```bash
npm install
npm run quality:check   # Enforces PR template contract via @build-once-spa/deploy-cli
npm run build           # Builds the plain-JS Workbench SPA + stamps version.json
npm test                # Runs unit + live local-edge HTTP + headless browser smoke tests
npm run dev:edge        # Serves the composed Workbench SPA via build-once-spa-platform local edge simulator
```
