# Testing & CI Guide (`shared-browser-client-components`)

## Verification Commands

| Command | Purpose |
| :--- | :--- |
| `npm run typecheck` | Strict TypeScript validation for both library (`tsconfig.json`) and Workbench (`tsconfig.workbench.json`) |
| `npm run build:lib` | Emits browser-ready ESM and `.d.ts` declarations into `dist-lib/` |
| `npm run build` | Builds `dist-lib/`, compiles Workbench, bundles with `@build-once-spa/vite`, and stamps `dist/version.json` |
| `npm run quality:check` | Enforces `.github/PULL_REQUEST_TEMPLATE.md` contract via `@build-once-spa/deploy-cli` |
| `npm test` | Rebuilds `dist-lib/` and executes all Node `node:test` suites (unit, contract, P0 media, and Chromium smoke) |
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
- **Components (`src/components/__tests__/`):** Custom Element registries, rendering, events, and virtualized recycler bounds.

### 2. Integration & Live Browser Smoke Suite (`tests/*.test.mjs`)
- Enforces zero-React / zero-Vue invariants, 47 registered Web Components, 14 publishable `@openclient/*` packages, 14 device targets, and `build-once-spa-platform` delegation.
- Spins up the local CloudFront + S3 edge simulator, serves the built Workbench under a gated subpath preview (`/previews/pr-142/`), and verifies HTTP headers, deep-link fallback, `version.json`, and headless Chromium DOM rendering.

---

## CI/CD & Quality Gates

- **Reusable GitHub Actions Workflow:** `.github/workflows/preview-release.yml` delegates PR preview hosting, live verification, and release promotion directly to `bbcawodu/Build-Once-SPA-Platform/.github/workflows/spa-preview-release.yml@main`.
- **RFC-001 Static Audit:** Enforces `<= 150 LOC` per non-test source file, `<= 1` exported class/file, barrel `index.ts` in every source directory, zero sibling shims, zero `: any` / `@ts-*` escape hatches, selector-only store reads, and zero `navigator.userAgent` leaks outside `src/platform/`.
