<div align="center">

# Testing & CI Guide

**`shared-browser-client-components` — Unit/contract suites, headless Chromium Workbench smoke checks, ES2017 legacy builds & RFC-001 gates**

[![Back to README](https://img.shields.io/badge/Docs-README-0ea5e9.svg)](../README.md)
[![Tests: 221 Passing](https://img.shields.io/badge/Tests-221%2F221%20Passing-22c55e.svg)](#verification-commands)
[![Coverage Gate](https://img.shields.io/badge/Coverage-95.5%25%20L%20%7C%2075.8%25%20B%20%7C%2090.7%25%20F-10b981.svg)](#verification-commands)
[![RFC-001 Audit](https://img.shields.io/badge/RFC--001-AST%20Lint%20%2B%20Audit-6366f1.svg)](#verification-commands)

[<kbd>&nbsp;README&nbsp;</kbd>](../README.md) [<kbd>&nbsp;Architecture&nbsp;</kbd>](./architecture.md) [<kbd>&nbsp;Directory Structure&nbsp;</kbd>](./directory-structure.md) [<kbd>&nbsp;Contributing&nbsp;</kbd>](../CONTRIBUTING.md)

</div>

> [!TIP]
> All unit and contract suites run natively on Node.js `>= 22.18.0` via `node:test` with zero Jest/Vitest overhead.

## Verification Commands

| Command | Purpose |
| :--- | :--- |
| `npm run typecheck` | Strict TypeScript validation for both library (`tsconfig.json`) and Workbench (`tsconfig.workbench.json`) |
| `npm run lint` | Runs the TypeScript AST RFC-001 architectural linter (`0 any`, `0 @ts-*`, selector-only store reads) |
| `npm run build:lib` | Emits browser-ready ESM and `.d.ts` declarations into `dist-lib/` |
| `npm run build:legacy` | Compiles ES2017 legacy target (`tsconfig.legacy.json`) for Chromium 53–70 Smart TV WebViews |
| `npm run build` | Builds `dist-lib/`, compiles Workbench, bundles with `@build-once-spa/vite`, and stamps `dist/version.json` |
| `npm run publish:plan` | Prepares all 14 `@openwebclient/*` packages and topologically plans publishing via `@build-once-spa/npm-publisher` |
| `npm run bench:tv` | Measures gzipped `dist-lib/` footprint per domain & enforces Smart TV budgets (`<= 55 KB` core+platform, `<= 165 KB` full library) |
| `npm run quality:check` | Enforces `.github/PULL_REQUEST_TEMPLATE.md` contract via `@build-once-spa/deploy-cli` |
| `npm test` | Rebuilds `dist-lib/` and executes all 221 `node:test` suites (unit, contract, TV budget/zero-leak, CBZ/EPUB/PDF decoders, Shadow-DOM WCAG, Jellyfin/OTT parity, and Chromium smoke) |
| `npm run test:coverage:gate` | Enforces RFC-001 §10.4 coverage safety floors (`lines >= 80%`, `branches >= 75%`, `functions >= 80%`) across `dist-lib/**` |
| `npm run dev:edge` | Runs the local CloudFront + S3 edge simulator from `build-once-spa-platform` against `dist/` |

---

## Test Pyramid

### 1. Domain Unit Suites (`src/**/__tests__/*.test.mjs`)
- **Core (`src/core/__tests__/`):** EventBus, reactive signals/store, selectors, 7-locale i18n + RTL, QR SVG generator, error manager, plugin registry.
- **Platform (`src/platform/__tests__/`):** All 10 `DeviceContext` capability profiles, TV remote/gamepad `InputManager`, DOM spatial navigation, modal focus traps.
- **Backend (`src/backend/__tests__/`):** Contract conformance across `streamingOtt`, `jellyfin`, and `inMemory` adapters.
- **Media & P0 Production Suites (`src/media/__tests__/`):**
  - Shaka DASH/HLS/DRM configuration, MSE gap recovery, EME/HDCP errors, binary BIF parsing, WebVTT/SRT/ASS XSS sanitization, audio/SyncPlay/download/cast controllers.
  - `p0ProductionGaps.test.mjs`: single-flight 401 refresh + retry/backoff + `Retry-After`, online/offline `NetworkMonitor`, batched QoE beacon flushing + `sendBeacon` unload, VAST XML parser, SSAI bidirectional timeline + mid-roll seek-lock, PAL nonce DI, concurrent-stream lease keep-alive + `409` eviction, BIF JPEG `ObjectURL` scrubbing + leak revocation, `SbcEndSlate`, and `SbcLiveCountdown`.
  - `tvBenchmarksAndJassub.test.mjs`: Smart TV gzipped bundle-size budgets (`core` 20.54 KB, `platform` 14.07 KB, 60 components 42.45 KB, full library 123.83 KB), 10,000-item virtual window `<= 14` DOM cap, 50-cycle `0` leaked BIF ObjectURLs, and lazy `createLazyJassubBridge` + `SbcVideoPlayer` disconnect teardown.
  - `bookDecodersAndShadowA11y.test.mjs`: Binary `.cbz` / `.epub` / `.pdf` decoding (`parseZipArchive`, ZIP-slip rejection, natural numeric page sort, OPF spine parsing, `%PDF-` text extraction, DI `epubjsAdapter`/`pdfjsAdapter`, `SbcBookReader.loadArchive()` ObjectURL teardown) and recursive Shadow-DOM `runA11yAudit()`.
- **Components (`src/components/__tests__/`):** Custom Element registries, rendering, events, and virtualized recycler bounds.

### 2. Integration & Live Browser Smoke Suite (`tests/*.test.mjs`)
- Enforces zero-React / zero-Vue invariants, 60 registered Web Components, 14 publishable `@openwebclient/*` packages, 14 device targets, and `build-once-spa-platform` delegation.
- Spins up the local CloudFront + S3 edge simulator, serves the built Workbench under a gated subpath preview (`/previews/pr-142/`), and verifies HTTP headers, deep-link fallback, `version.json`, and headless Chromium DOM rendering.

---

## CI/CD & Quality Gates

- **Reusable GitHub Actions Workflow:** `.github/workflows/preview-release.yml` delegates PR preview hosting, live verification, and release promotion directly to `build-once-spa/Build-Once-SPA-Platform/.github/workflows/spa-preview-release.yml@main`.
- **PR & `main` Merge Gate:** `.github/workflows/pr-merge-gate.yml` + `.github/rulesets/main-branch-protection.json` + `.github/CODEOWNERS` reject PRs and merges to `main` if strict TS, RFC-001 §7.5 AST lint, `test:coverage:gate` (`80/75/80`), `publish:plan`, or PR template quality sections fail.
- **RFC-001 Static Audit:** Enforces `<= 150 LOC` per non-test source file, `<= 1` exported class/file, barrel `index.ts` in every source directory, zero sibling shims, zero `: any` / `@ts-*` escape hatches, §7.5 contract JSDoc + semantic spacing, selector-only store reads, and zero `navigator.userAgent` leaks outside `src/platform/`.
