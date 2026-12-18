<div align="center">

# Visual Walkthrough & Demo Guide

**`shared-browser-client-components` — Zero-framework Web Components (66 `sbc-*`), RFC-005 Display Matrix & `<sbc-layout-inspector>`, gated ambient previews, dual-backend DI (OTT & Jellyfin), 14 granular `@openwebclient/*` packages & build-once subpath verification**

[![Library README](https://img.shields.io/badge/Docs-README-0ea5e9.svg)](./README.md)
[![Web Components: 66](https://img.shields.io/badge/Web%20Components-66%20sbc--*-22c55e.svg)](#demo-1--workbench-spa-on--vs-subpath-pr-preview)
[![Packages: 14](https://img.shields.io/badge/Packages-14%20%40openwebclient%2F*-6366f1.svg)](#demo-3--14-granular-openwebclient-packages--topological-publishing)
[![Tests: 332 Passing](https://img.shields.io/badge/Tests-332%2F332%20Passing-22c55e.svg)](#optional-live-runbook)

**Jump to:** &nbsp; [**🏠 README →**](./README.md) &nbsp;·&nbsp; [**☁️ Sky-High Boundary Matrix →**](#sky-high-control-plane-overview-boundary-proof-matrix) &nbsp;·&nbsp; [**✅ Coverage Matrix →**](#coverage-matrix-happy-paths--sad-paths) &nbsp;·&nbsp; [**🧩 Demo 1: Workbench →**](#demo-1--workbench-spa-on--vs-subpath-pr-preview) &nbsp;·&nbsp; [**🛠 Live Runbook →**](#optional-live-runbook)

</div>

> [!NOTE]
> Every screenshot and JSON capture below was generated directly from this repository's compiled Workbench SPA (`dist/`), local CloudFront + S3 edge simulator (`build-once-spa-platform`), and `@build-once-spa/npm-publisher`—zero external services or React/Vue dependencies required.

## Sky-High Control-Plane Overview (Boundary Proof Matrix)

To make architectural boundaries immediately verifiable rather than abstract, inspect all **4 isolation planes** across the 66 `sbc-*` components from a system-wide view first, then isolate any individual boundary via the live Workbench (`https://openwebclient.github.io/openwebclient/`), the progressive-disclosure **`<sbc-layout-inspector>`** (`Shift+D` / **Inspect Layout**), or automated probes:

| Boundary Plane | Stage 1: Sky-High Baseline (All Targets / Roles) | Stage 2: Isolated Scope Projection | Stage 3: Active Adversarial Probe (`ALLOW` vs. `DENY`) | Stage 4: Plain-Language Blast-Radius Contrast |
| :--- | :--- | :--- | :--- | :--- |
| **Zero-Platform-Awareness (`platform/` vs. `components/`)** | All 7 device profiles (`Desktop`, `Mobile`, `Tizen`, `webOS`, `VIDAA`, `PlayStation`, `Xbox`) declared in one capability matrix | Switch active `DeviceContext` in Dev Tools → UI adapts LRUD focus, layout, and codecs via capability flags only | AST lint rejects `navigator.userAgent` / vendor globals outside `platform/` (`0` violations) | Naive `if (isTizen)` scattered across UI breaks SSR, unit tests, and every new OEM port |
| **Dual-Backend DI (`MediaBackendContract`)** | Both `Jellyfin REST + /socket` and `Commercial OTT / SVOD` + `InMemory` share identical UI components | Swap backend adapter via Dev Tools → navigation rail, paywall/plans, Admin Console, and playback dynamically project allowed capabilities | `assertMediaBackendContract()` fails fast on missing adapter methods; `409` stream-limit eviction blocks unauthorized concurrent playback | Hardcoded vendor API calls inside UI views lock teams into one backend forever |
| **Shadow-DOM & Consent Security** | All 61 components share strict Shadow-DOM templates + TCF v2.2/OneTrust consent registry | Toggle consent/theme/focus state per component family (`sbc-atoms`..`sbc-ecosystem`) | Inject `<img src=x onerror=alert(1)>` or disable telemetry consent → Shadow DOM escapes XSS & consent gate drops unconsented analytics | Unescaped DOM templates or ungated telemetry leak sessions and violate GDPR/HIPAA |
| **Constrained-Device Memory & Subpath Mounts** | 10,000-item rails + BIF/CBZ/JASSUB decoders + gated ambient previews + `/` vs `/previews/pr-142/` mounts | Drop into Low-RAM TV preset in `<sbc-layout-inspector>` → `createViewportReclaimer` caps DOM at `<= 14` nodes & `canPlayAmbientPreview` blocks `<video>` previews | `bench:tv` asserts `core+platform <= 55 KB`, full 66-component library `217.39 KB <= 230 KB`, `0` leaked `ObjectURL`s/`<video>` decoders, and `0` box leaks on `0→1` sweep | Unbounded media DOM lists & ungated preview decoders OOM-crash low-RAM Smart TVs after 15 minutes of browsing |

### Multi-Perspective Role Deep Dive & Cost-Benefit Summary

In the live Workbench Home Overview, switch between **Product Designer · Staff Engineer · EM / PM · CTO** in one calm single-panel switcher to verify role-specific metrics (`$252k–$396k/yr` / `140–220 eng-hrs/mo` multi-OEM savings vs. separate Web/TV forks, `48.43 KB` gzip `core+platform`, `<= 14` TV DOM nodes, `< 60s` SDUI/kill-switch incident mitigation, and `0` box leaks across the 11-step `320px–1920px` sweep). See the full before-vs-after assumptions and trade-off table in [`README.md`](./README.md#multi-perspective-deep-dive--cost-benefit-analysis).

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
- **Verified by live Chromium smoke test:** `tests/components.test.ts` serves `dist/` on the local CloudFront simulator and asserts 0 console errors, 0 uncaught exceptions, and valid `version.json` SHA parity.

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
- **Executable RFC PR Compliance Gate (`npm run rfc:score`):** `.github/workflows/rfc-compliance.yml` evaluates PR diffs against the pinned `bbcawodu/engineering-rfcs@v2.16` manifest (overrideable via `vars.RFC_REPO` / `--rfc-source`), enforcing deterministic `MUST` rules (`FM-1`..`FM-5`), posting a `0–100` Markdown scorecard with copy-paste fix suggestions, and uploading SARIF inline PR annotations.
- **Dual Exports (`exports`):** Modern ES2022 subpaths (`.`, `./core`, `./platform`, `./backend`, `./media`, `./components`) plus ES2017 `./legacy` (`dist-legacy/index.js`) for Chromium 53–70 Smart TV WebViews, paired with `"sideEffects": false` for clean bundler tree-shaking.
- **Smart TV Performance & Zero-Leak Gate (`npm run bench:tv`):** Enforces deterministic sorted gzipped unminified size ceilings across `packages/*/dist/` (`core` **29.77 KB** `<= 30 KB`, `platform` **18.66 KB** `<= 25 KB`, `core+platform` **48.43 KB** `<= 55 KB`, all 66 `sbc-*` components **102.97 KB**, full 363-file library **217.39 KB** `<= 230 KB`), caps 10,000-item `computeVirtualWindow` renders at `<= 14` DOM nodes, and asserts `0` leaked BIF/CBZ `ObjectURL`s and `0` leaked `<video>` preview decoders across disconnect and unhover cycles.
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

---

## Where to Go Next

- **Status:** **End of Component Library Walkthrough** — you now have all 64 `sbc-*` Web Components, dual-backend DI proofs, and Smart TV benchmark gates.
- **Next Logical Steps:** [**🏠 Back to Library README →**](./README.md) &nbsp;·&nbsp; [**🧭 Codebase Tour →**](./CODEBASE_TOUR.md) &nbsp;·&nbsp; [**🤝 Contributing Guide →**](./CONTRIBUTING.md)
