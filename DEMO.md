<div align="center">

# Visual Walkthrough & Demo Guide

**`shared-browser-client-components` — Zero-framework Web Components (60 `sbc-*`), dual-backend DI (OTT & Jellyfin), 14 granular `@openwebclient/*` packages & build-once subpath verification**

[![Library README](https://img.shields.io/badge/Docs-README-0ea5e9.svg)](./README.md)
[![Web Components: 60](https://img.shields.io/badge/Web%20Components-60%20sbc--*-22c55e.svg)](#demo-1--workbench-spa-on--vs-subpath-pr-preview)
[![Packages: 14](https://img.shields.io/badge/Packages-14%20%40openclient%2F*-6366f1.svg)](#demo-3--14-granular-openwebclient-packages--topological-publishing)
[![Tests: 156 Passing](https://img.shields.io/badge/Tests-156%2F156%20Passing-22c55e.svg)](#optional-live-runbook)

[<kbd>&nbsp;README&nbsp;</kbd>](./README.md) [<kbd>&nbsp;Coverage Matrix&nbsp;</kbd>](#coverage-matrix-happy-paths--sad-paths) [<kbd>&nbsp;Demo 1: Workbench&nbsp;</kbd>](#demo-1--workbench-spa-on--vs-subpath-pr-preview) [<kbd>&nbsp;Demo 2: Media & Backends&nbsp;</kbd>](#demo-2--dual-backend-di-media-pipeline--parity-capabilities) [<kbd>&nbsp;Demo 3: 14-Package Publishing&nbsp;</kbd>](#demo-3--14-granular-openwebclient-packages--topological-publishing) [<kbd>&nbsp;Live Runbook&nbsp;</kbd>](#optional-live-runbook)

</div>

> [!NOTE]
> Every screenshot and JSON capture below was generated directly from this repository's compiled Workbench SPA (`dist/`), local CloudFront + S3 edge simulator (`build-once-spa-platform`), and `@build-once-spa/npm-publisher`—zero external services or React/Vue dependencies required.

<details>
<summary><b>Table of Contents</b></summary>

- [Coverage Matrix: Happy Paths & Sad Paths](#coverage-matrix-happy-paths--sad-paths)
- [Demo 1 — Workbench SPA on `/` vs. Subpath PR Preview (`/previews/pr-142/`)](#demo-1--workbench-spa-on--vs-subpath-pr-preview)
- [Demo 2 — Dual-Backend DI, Media Pipeline & Parity Capabilities](#demo-2--dual-backend-di-media-pipeline--parity-capabilities)
- [Demo 3 — 14 Granular `@openwebclient/*` Packages & Topological Publishing](#demo-3--14-granular-openwebclient-packages--topological-publishing)
- [Demo 4 — Industry-Standard Dependency Hygiene, Smart TV Benchmarks & Lazy `JASSUB`](#demo-4--industry-standard-dependency-hygiene-smart-tv-benchmarks--lazy-jassub)
- [Optional Live Runbook](#optional-live-runbook)

</details>

---

## Coverage Matrix: Happy Paths & Sad Paths

| Demo | Capabilities Demonstrated | Happy Paths | Sad Paths & Automated Guardrails |
| :--- | :--- | :--- | :--- |
| **[Demo 1](#demo-1--workbench-spa-on--vs-subpath-pr-preview)** | 60 `sbc-*` Web Components + `@build-once-spa/runtime-base-path` & `@build-once-spa/vite` | Identical compiled Workbench SPA boots cleanly at `/` and `/previews/pr-142/` with zero React/Vue | Bare prefix redirects (`302`), missing static chunks return clean `404`, Shadow DOM escapes all XSS inputs |
| **[Demo 2](#demo-2--dual-backend-di-media-pipeline--parity-capabilities)** | `MediaBackendContract` (OTT, Jellyfin REST + `/socket`, InMemory), Shaka MSE/EME, FairPlay/AVPlay, VAST/VMAP/IMA/OMID/TrueX, TCF consent, `libass` | Single-flight 401 refresh, tiled Trickplay sprites, dynamic `DeviceProfile`, HDCP 2.2→1.4 caps, WCAG audit | Rejects invalid contract adapters (`assertMediaBackendContract`), enforces `409` stream-limit eviction, blocks unconsented telemetry |
| **[Demo 3](#demo-3--14-granular-openwebclient-packages--topological-publishing)** | `@build-once-spa/npm-publisher` + `scripts/prepare-component-packages.ts` | Emits all 14 `@openwebclient/*` packages in dependency order (`sbc-core` -> `sbc-components` -> umbrella) | Detects missing built entries, rejects circular dependencies, skips already-published versions idempotently |
| **[Demo 4](#demo-4--industry-standard-dependency-hygiene-smart-tv-benchmarks--lazy-jassub)** | `dependencies` vs `devDependencies`, `./legacy` ES2017 target, `bench:tv` budgets, lazy `JASSUB` + binary CBZ/EPUB/PDF decoders + Shadow-DOM WCAG | Full 60-component library measures **123.83 KB gzip** (`components/` **42.45 KB**); 10k-item rail caps at `<= 14` DOM nodes; lazy `JASSUB` & `SbcBookReader.loadArchive()` dispose cleanly on disconnect; `runA11yAudit` traverses nested Shadow DOMs | CI fails on budget overshoot, leaked BIF/CBZ `ObjectURL`s, ZIP-slip paths, Shadow-DOM WCAG errors, or if `vite`/`deploy-cli`/`react`/`vue` enters runtime `dependencies` |

---

## Demo 1 — Workbench SPA on `/` vs. Subpath PR Preview

The standalone TypeScript Workbench exercises the 60 modular Custom Elements (`sbc-*`) and proves that one compiled artifact (`dist/`, stamped via `@build-once-spa/deploy-cli` and bootstrapped via `@build-once-spa/vite`) boots identically at root `/` and under `/previews/pr-142/`:

### 1A. Root Production Mount (`/`)

![Workbench SPA rendered at root mount / with zero-framework Web Components](./docs/demo/assets/01-workbench-root.png)

### 1B. Subpath PR Preview Mount (`/previews/pr-142/`)

![Identical Workbench SPA artifact rendered under /previews/pr-142/ subpath mount](./docs/demo/assets/02-workbench-pr-preview.png)

- **Zero framework overhead:** Both views render purely through standard Custom Elements + Shadow DOM + `--sbc-*` CSS design tokens.
- **Verified by live Chromium smoke test:** `tests/components.test.mjs` serves `dist/` on the local CloudFront simulator and asserts 0 console errors, 0 uncaught exceptions, and valid `version.json` SHA parity.

---

## Demo 2 — Dual-Backend DI, Media Pipeline & Parity Capabilities

Every controller and UI component interacts only with an injected `MediaBackendContract`:

- **Jellyfin Parity:** Authentic `MediaBrowser` REST headers + persistent `/socket` WebSocket (`ForceKeepAlive` / backoff reconnect / `Playstate` / `SyncPlay` / `LibraryChanged`), Jellyfin 10.9+ tiled JPEG Trickplay sprites, dynamic `MediaCapabilities` `DeviceProfile` probing, DI WASM `libass` (`JASSUB`) bridge with `±ms` delay & dual subtitles, MediaSegments skip normalizer, Book/Photo/Music players, 8-tab Admin Console, Setup Wizard, Multi-Server Switcher, Metadata Editor, and Theme/Custom-CSS manager.
- **OTT / Smart TV / Console Parity:** OAuth2 + single-flight 401 refresh, Shaka MSE/EME + Safari FairPlay SPC/CKC + HDCP 2.2→1.4 downgrade + offline `persistent-license` DRM + legacy Tizen `webapis.avplay` fallback, VAST/VMAP/IMA/OMID/TrueX/SSAI/PAL ad stack, TCF v2.2/OneTrust consent gating for Sentry/Datadog/Mux/Segment, live Tizen/webOS/Console OEM IAP billing drivers, account migration/SSO UI, release calendar, faceted filter bar, custom lists, spoiler-guarded community panel, hover/focus trailer preview, offline `sw.js` generator, XSS-safe SSR renderer, and WCAG 2.1 AA auditor.

---

## Demo 3 — 14 Granular `@openwebclient/*` Packages & Topological Publishing

Running `npm run publish:plan` compiles `dist-lib/`, emits 14 independently installable packages under `dist-packages/`, rewrites relative domain imports to scoped `@openwebclient/*` imports, and validates topological publish order via `@build-once-spa/npm-publisher`:

```bash
npm run publish:plan
```

```json
{
  "ok": true,
  "registry": {
    "registryUrl": "https://registry.npmjs.org/",
    "scope": "@openwebclient",
    "authTokenEnv": "NPM_TOKEN",
    "access": "public",
    "tag": "latest"
  },
  "counts": { "total": 14, "publish": 14, "skipExisting": 0, "invalid": 0 }
}
```

- **Topological order guaranteed:** `@openwebclient/sbc-core` & `@openwebclient/sbc-dom-utils` publish first -> domain packages (`sbc-platform`, `sbc-backend`, `sbc-media`) -> 7 component-family packages (`sbc-atoms` through `sbc-ecosystem`) -> aggregated `@openwebclient/sbc-components` -> umbrella `@openwebclient/shared-browser-client-components`.
- **Injectable registry:** Pass `--registry https://npm.pkg.github.com/` or set `NPM_REGISTRY_URL` to target npmjs, GitHub Packages, Verdaccio, Artifactory, or AWS CodeArtifact without code changes.

---

## Demo 4 — Industry-Standard Dependency Hygiene, Smart TV Benchmarks & Lazy `JASSUB`

- **Runtime `dependencies`:** Strictly `@build-once-spa/runtime-base-path` and `shaka-player` (zero build tools, zero CI CLIs, zero React/Vue).
- **Tooling `devDependencies`:** `@build-once-spa/vite`, `@build-once-spa/deploy-cli`, `@build-once-spa/npm-publisher`, `typescript`, `@types/node`.
- **Executable RFC PR Compliance Gate (`npm run rfc:score`):** `.github/workflows/rfc-compliance.yml` evaluates PR diffs against the pinned `bbcawodu/engineering-rfcs@v2.6` manifest (overrideable via `vars.RFC_REPO` / `--rfc-source`), enforcing deterministic `MUST` rules (`FM-1`..`FM-4`), posting a `0–100` Markdown scorecard with copy-paste fix suggestions, and uploading SARIF inline PR annotations.
- **Dual Exports (`exports`):** Modern ES2022 subpaths (`.`, `./core`, `./platform`, `./backend`, `./media`, `./components`) plus ES2017 `./legacy` (`dist-legacy/index.js`) for Chromium 53–70 Smart TV WebViews, paired with `"sideEffects": false` for clean bundler tree-shaking.
- **Smart TV Performance & Zero-Leak Gate (`npm run bench:tv`):** Enforces gzipped unminified size ceilings across `dist-lib/` (`core` **20.54 KB**, `platform` **14.07 KB**, all 60 `sbc-*` components **42.45 KB**, full 263-file library **123.83 KB** `<= 165 KB`), caps 10,000-item `computeVirtualWindow` renders at `<= 14` DOM nodes, and asserts `0` leaked BIF/CBZ `ObjectURL`s across 50 scrub cycles and component disconnects.
- **Lazy `JASSUB` (`libass`), Binary Book Decoders & Shadow-DOM WCAG:** `createLazyJassubBridge` adds `0 KB` to initial boot (falls back cleanly to `dom-fallback` when WASM/worker assets are absent) and destroys the worker on `SbcVideoPlayer.disconnectedCallback()`. `decodeBookArchive` (`decodeCbzArchive`, `decodeEpubArchive`, `decodePdfDocument`) parses raw `.cbz`/`.epub`/`.pdf` binaries with ZIP-slip rejection, natural page sorting, DI `epubjsAdapter`/`pdfjsAdapter` hooks, and leak-free `SbcBookReader.loadArchive()` teardown. `runA11yAudit` recursively inspects every nested ShadowRoot with per-scope duplicate-ID checks.

---

## Optional Live Runbook

<details>
<summary><b>Run all builds, 156 unit/contract/benchmark/Chromium tests, 14-package publish plan & local Workbench locally</b></summary>

```bash
# Typecheck, AST RFC-001 lint, ES2022 + ES2017 legacy builds, Smart TV budgets, quality contract & 156 tests
npm run typecheck
npm run lint
npm run build
npm run build:legacy
npm run bench:tv
npm run quality:check
npm test

# Prepare & plan all 14 granular @openwebclient/* packages against an injectable registry
npm run publish:plan

# Serve the built Workbench SPA on the local CloudFront + S3 edge simulator
npm run dev:edge
# Open http://127.0.0.1:4173/ and http://127.0.0.1:4173/previews/pr-142/
```

</details>
