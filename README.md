<div align="center">

# Shared Browser Client Components

**Part of the OpenClient Media Ecosystem — Zero-framework Web Components authored in maximum-strict TypeScript (consumable by both plain JS and strict TS apps), DI Backend Contract (`MediaBackendContract`), 14-target `DeviceContext` & production MSE/EME/Ad/QoE media pipeline**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Zero React / Vue](https://img.shields.io/badge/Frameworks-0%20React%20%7C%200%20Vue-22c55e.svg)](#problems-solved)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![RFC v2.17: 42 Rules](https://img.shields.io/badge/RFC%20v2.17-42%20Rules-0ea5e9.svg)](https://github.com/bbcawodu/engineering-rfcs)
[![Web Components: 66](https://img.shields.io/badge/Web%20Components-66%20sbc--*-0ea5e9.svg)](#66-modular-web-components--14-openwebclient-workspace-packages)
[![Packages: 14](https://img.shields.io/badge/Packages-14%20%40openwebclient%2F*-6366f1.svg)](#66-modular-web-components--14-openwebclient-workspace-packages)
[![Tests: 336 Passing](https://img.shields.io/badge/Tests-336%2F336%20Passing-22c55e.svg)](./docs/testing-and-ci.md)
[![Coverage Gate](https://img.shields.io/badge/Coverage-94.0%25%20L%20%7C%2078.4%25%20B%20%7C%2087.4%25%20F-10b981.svg)](./docs/testing-and-ci.md)
[![TV Core+Platform: 48.4 KB Gzip](https://img.shields.io/badge/Smart%20TV%20Core%2BPlatform-48.4%20KB%20Gzip-10b981.svg)](#smart-tv-performance--zero-leak-benchmarks-npm-run-benchtv)

**Jump to:** &nbsp; [**🚀 Live Workbench ↗**](https://openwebclient.github.io/openwebclient/) &nbsp;·&nbsp; [**📺 Install on LG / Samsung TV →**](./docs/device-installation-guide.md) &nbsp;·&nbsp; [**🧭 Codebase Tour →**](./CODEBASE_TOUR.md) &nbsp;·&nbsp; [**🎬 Visual Demo →**](./DEMO.md) &nbsp;·&nbsp; [**🏗️ Architecture →**](./docs/architecture.md) &nbsp;·&nbsp; [**🗺️ Directory Map →**](./docs/directory-structure.md) &nbsp;·&nbsp; [**✅ Testing & CI →**](./docs/testing-and-ci.md) &nbsp;·&nbsp; [**🌐 Localization →**](./docs/localization.md) &nbsp;·&nbsp; [**🤝 Contributing →**](./CONTRIBUTING.md)

</div>

> [!TIP]
> **Everyday Intuition First:** Think of OpenClient like **universal LEGO bricks built directly into every web browser and Smart TV**—no giant framework engine required. The library is **authored in maximum-strict TypeScript (consumable by both plain JS and strict TS apps)** under the MIT license. Try the **[live Workbench on GitHub Pages](https://openwebclient.github.io/openwebclient/)** (featuring a 1-click dismissible **3-step Interactive Guided Walkthrough**) or see **[`DEMO.md`](./DEMO.md)** for screenshots and 14-package `@openwebclient/*` walkthroughs.
>
> **Plain-Language Key Terms:** **Custom Elements (`sbc-*`)** = native browser HTML tags with built-in style isolation (Shadow DOM) and zero React/Vue runtime · **DI Backend Contract (`MediaBackendContract`)** = Dependency Injection interface letting you plug in Jellyfin, commercial OTT, or in-memory backends without editing UI code · **LRUD** = Left/Right/Up/Down TV remote directional navigation · **SDUI** = Server-Driven UI layouts controlled remotely without waiting for app store reviews · **Zero-Platform-Awareness** = components read simple capability flags instead of checking `navigator.userAgent` or TV vendor globals · **MSE / EME / QoE** = Media Source Extensions (adaptive HLS/DASH video), Encrypted Media Extensions (DRM playback), and Quality of Experience telemetry.

<details>
<summary><b>Table of Contents</b></summary>

- [Problems Solved](#problems-solved)
- [Multi-Perspective Deep Dive & Cost-Benefit Analysis](#multi-perspective-deep-dive--cost-benefit-analysis)
- [Architecture Overview](#architecture-overview)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Backend Dependency Injection (`src/backend/`)](#backend-dependency-injection-srcbackend)
- [Production Media, Ad & Telemetry Stack (`src/media/`)](#production-media-ad--telemetry-stack-srcmedia)
- [67 Modular Web Components & 14 `@openwebclient/*` Workspace Packages](#67-modular-web-components--14-openwebclient-workspace-packages)
- [Smart TV Performance & Zero-Leak Benchmarks (`npm run bench:tv`)](#smart-tv-performance--zero-leak-benchmarks-npm-run-benchtv)
- [Supported Platforms & Browsers](#supported-platforms--browsers)
- [Strict Delegation to `build-once-spa-platform`](#strict-delegation-to-build-once-spa-platform)
- [Documentation](#documentation)

</details>

---

## Problems Solved

Multi-platform streaming clients routinely duplicate UI primitives, spatial navigation, DRM/MSE recovery, ad tracking, and API adapters across separate Web, Smart TV, and Console codebases:

- **Framework lock-in & TV memory overhead:** Heavy virtual-DOM frameworks inflate bundle size and heap usage on low-RAM Smart TV WebViews (Tizen, webOS, VIDAA). This library ships **67 small, composable zero-framework Web Components** across **14 independently installable npm packages**, including a virtualized `sbc-recycler-rail` for 10,000+ item catalogs, mount-once `PatchableElement` + `<sbc-slider>`, live `<sbc-layout-inspector>` RFC-005 container debugging, and strictly gated muted ambient video previews (`canPlayAmbientPreview`).
- **Vendor-coupled backend calls:** Components hardcoding a single REST API cannot run against both commercial SVOD/OTT backends and self-hosted Jellyfin servers. Every controller consumes an injected `MediaBackendContract`.
- **Fragmented playback, ad & QoE stacks:** Unifying DASH/HLS playback, Widevine/PlayReady/FairPlay EME, VAST/SSAI ad guardrails, BIF thumbnail scrubbing, concurrent-stream leases, and unload-safe QoE beacons prevents regressions across 14 target devices.
- **Re-implemented deployment plumbing:** Rather than duplicating base-path routing, subpath deep links, or PR preview gates, all runtime and CI/CD platform concerns delegate directly to [`build-once-spa-platform`](https://github.com/build-once-spa/Build-Once-SPA-Platform).

---

## Multi-Perspective Deep Dive & Cost-Benefit Analysis

Different people evaluate a client platform through different lenses—a designer checks motion and breakpoints, a staff engineer checks TV memory leaks, a founder checks time-to-living-room, and a researcher checks formal invariants. In the live Workbench Home Overview, complete the 1-click dismissible **3-step Interactive Guided Walkthrough** (*Try the Cinema Player* → *Inspect Layout* → *Switch Role Perspective*) and switch across all **6 stakeholder tabs** in one calm panel:

### Role-Based Evaluation Matrix (Product Designer · Staff Engineer · EM / PM · CTO · Founder / CEO · Academic / CS Researcher)

| Perspective | Primary Evaluation Question | Concrete Architecture Proof in OpenClient | Live Verification Entry Point |
| :--- | :--- | :--- | :--- |
| **Product Designer** | *Can one design system feel cinema-grade on Desktop, Mobile, and 10ft Smart TV without broken breakpoints or motion hazards?* | 5 Shadow-DOM-piercing `--sbc-*` theme presets, RFC-005 Display Matrix (`top-bar`, `bottom-bar`, `top-bar-drawer`, `64px` TV rail), `<sbc-layout-inspector>` with 7 real `DeviceContext` chips + numeric `W×H` + `⇄ Rotate` + `0→1` scrub, and `canPlayAmbientPreview` automatically blocking video previews on `prefers-reduced-motion`, `saveData`, and low-RAM TVs. | Open Workbench → click **Inspect Layout** (or press `Shift+D`) → click **Run 0→1 Sweep** (`0` box leaks). |
| **Staff Engineer** | *Will this survive maximum-strict TS, plain JS consumers, low-RAM Smart TV WebViews, and multi-hour soak sessions?* | Authored in maximum-strict TypeScript (consumable by both plain JS and strict TS apps), zero React/Vue runtime, `48.43 KB` gzip `core + platform` (`<= 55 KB`), `<= 14` mounted DOM nodes on 10,000-item virtual rails, deterministic `BaseElement.disconnectedCallback()` + `teardownAmbientVideo()` (`pause` → remove `src` → `load()` → remove node), `0` `any`/`@ts-ignore`, and ES2017 `./legacy` exports. | Run `npm run bench:tv && npm run test:coverage:gate && npm run rfc:score`. |
| **EM / PM** | *How fast do features ship across 14 platforms, and how do we contain regressions without 14-day TV store re-submissions?* | One codebase across Browser, Smart TV, and Console targets; Server-Driven UI (`<sbc-sdui-page>`) + live remote component kill-switches (`setComponentFeatureFlags`); shareable `?layout=&layoutW=&layoutH=` repro links; ephemeral per-PR HTTPS preview URLs (`build-once-spa`). | Switch presets in `<sbc-layout-inspector>` and copy the synced `?layout=` URL query. |
| **CTO** | *What is the multi-year CapEx/OpEx leverage, vendor lock-in exposure, and governance posture?* | MIT-licensed W3C Custom Elements eliminate framework rewrite cycles; `MediaBackendContract` DI swaps Jellyfin, commercial OTT, or proprietary backends with `0` UI rewrites; OIDC federated npm publishing + RFC `v2.17` (`42` rules) CI compliance gates enforce org-wide standards automatically. | Run `npm run publish:plan` (`14/14` valid packages) & review `build-once-spa.config.ts`. |
| **Founder / CEO** | *Can one lean team launch Web, Mobile, Smart TV, and Console together without paying SDK taxes or 12-month TV delays?* | Single MIT codebase ships simultaneously across 14 OEM targets (`$0` proprietary SDK fees, `$252k–$396k/yr` avoided multi-OEM duplication); `< 60s` remote SDUI/kill-switch hotfixes protect retention; Sigstore npm provenance and automated CI gates de-risk enterprise due diligence. | Open the live Workbench Guided Walkthrough → test Cinema Player, Mobile/TV layout, and Role tabs in `< 30s`. |
| **Academic / CS Researcher** | *Are the layout, virtualization, dependency-graph, and specification invariants formally bounded and reproducibly testable?* | Pure layout lattice function `f(DeviceContext, ContainerDimensions, Override) -> ResolvedDisplayLayout`; `O(1)` virtualized DOM bound (`<= 14` nodes @ `n = 10,000`); acyclic 14-package DAG (`npm run graph:impact`); deterministic 50-cycle soak proofs (`0` leaked `ObjectURL`s/decoders); `42` executable AST/semantic RFC `v2.17` rules verified in CI. | Run `npm run graph:impact -- packages/ui-kit/src/layout/displayMatrix.ts` & `npm run rfc:score`. |

### Quantitative & Qualitative Before-vs-After Cost-Benefit Analysis

*Baseline assumptions: 6-engineer client team across Web + 2 Smart TV/Console tracks, 24 releases/year, blended engineering cost `$150/eng-hr` (`~$300k/yr` fully loaded per engineer), 10,000-title catalog, 512–1024 MB Smart TV WebView memory ceiling.*

| Dimension | Status Quo (Separate React/Vue Web + Forked TV Apps) | OpenClient (`@openwebclient/*` Zero-Framework Architecture) | Conservative Quantified Delta |
| :--- | :--- | :--- | :--- |
| **Multi-Platform Feature Duplication** | 2–3× re-implementation of rails, player HUD, auth, and LRUD across Web, Tizen, webOS, and Consoles (`~260–340 eng-hrs/mo`) | Single Custom Elements + `DeviceContext` + RFC-005 Display Matrix (`~100–130 eng-hrs/mo`) | **Saves `140–220 eng-hrs/mo` (`$252k–$396k/yr`)** |
| **Responsive & TV QA Triage** | Manual device-lab repros + CSS breakpoint whack-a-mole (`~40–60 eng-hrs/mo`) | Live `<sbc-layout-inspector>` presets, 11-step `0→1` box-leak sweep & shareable `?layoutW=&layoutH=` URLs (`~10–15 eng-hrs/mo`) | **Saves `30–45 eng-hrs/mo` (`$54k–$81k/yr`)** |
| **Runtime Footprint & TV Stability** | `140–220 KB` gzip framework + router + UI shell; unbounded DOM lists & leaked preview `<video>` decoders OOM low-RAM TVs | `48.43 KB` gzip `core + platform` (`217.39 KB` full 66-component suite), `<= 14` DOM nodes @ `n = 10,000`, `0` leaked decoders/ObjectURLs | **`65–78%` lower core runtime gzip; `0` OOM leaks in 50-cycle CI soak** |
| **Emergency TV Incident Mitigation** | `7–14 days` OEM store review for hotfixes | `< 60 seconds` via SDUI layout updates & remote `BaseElement` kill-switches | **`> 99%` MTTR reduction on UI/rail regressions** |
| **Backend Migration / Multi-Tenant Cost** | UI components coupled to vendor REST payloads (`6–12 eng-months` to switch) | Injected `MediaBackendContract` (OTT, Jellyfin, InMemory) | **`0` UI rewrites on backend swap** |

> **Where NOT to adopt OpenClient:** If you are building a single-platform internal admin CRUD app solely on modern desktop Chrome with a React-only team and zero Smart TV, Console, or media-playback requirements, a standard React component kit avoids Web Component Shadow-DOM ergonomics trade-offs and will ship faster on day 1.

---

## Architecture Overview

```mermaid
flowchart LR
    Core["Core Primitives (EventBus, Store, I18n, TCF/OneTrust Consent, Vendor Sinks, SW/SSR/WCAG, ThemeManager, Router)"] --> Media["Media & Ad Stack (Shaka MSE/EME, FairPlay/HDCP/Offline DRM, Tizen AVPlay, VAST/VMAP/IMA/OMID/TrueX/SSAI/PAL, Trickplay, libass, QoE)"]
    Platform["Platform Layer (14 Device Profiles, Input, SpatialNav, OEM Hooks/TTS, Tizen/webOS/Console IAP, Automation)"] --> Components["67 Modular Web Components (14 @openwebclient/* Packages)"]
    Core --> Components
    Media --> Components
    Backend["Injected MediaBackendContract (OTT, Jellyfin REST + WebSocket /socket, InMemory + Retry/401)"] --> Components
    BOSP["build-once-spa-platform (runtime-base-path, vite, deploy-cli)"] --> Core
```

---

## Prerequisites

- **Node.js** `>= 22.18.0` (native TypeScript type-stripping supported for scripts and tests)
- **npm** `>= 10`
- **Chromium / Google Chrome** *(optional)* — automatically detected by `@build-once-spa/deploy-cli` for live Workbench headless browser smoke verification

---

## Getting Started

```bash
npm install
npm run typecheck       # Strict TypeScript check (library + Workbench)
npm run packages:prepare  # Builds dist-lib/ + emits 14 granular @openwebclient/* packages into dist-packages/
npm run publish:plan      # Topologically plans component package publishing via @build-once-spa/npm-publisher
npm run publish:dry-run   # Runs npm publish --dry-run against an injectable registry (NPM_REGISTRY_URL)
npm run publish:packages  # Publishes new component package versions idempotently to NPM_REGISTRY_URL
npm run build           # Builds dist-lib/ + Workbench SPA + stamps version.json
npm run bench:tv        # Enforces Smart TV gzipped bundle-size budgets across all domains & 67 Web Components
npm run quality:check   # Enforces PR template quality contract via @build-once-spa/deploy-cli
npm run rfc:score       # Scores PR diff against pinned RFC v2.17 manifest (42 rules; injectable --rfc-repo / --rfc-source)
npm test                # Runs all 336 unit, contract, SDUI, Display Matrix/Inspector, Guided Tour/6-Role, ambient preview, TV budget & Chromium smoke tests
npm run dev:edge        # Serves Workbench SPA via build-once-spa-platform local edge simulator
```

---

## Backend Dependency Injection (`src/backend/`)

Every component, plugin, and consuming application interacts with an injected **`MediaBackendContract`** validated by `assertMediaBackendContract()`:

| Adapter | Export | Capabilities & Parity |
| :--- | :--- | :--- |
| **Streaming OTT / SVOD API** | `createStreamingOttBackendAdapter` | OAuth2 password + Device PIN + QR pairing + single-flight 401 token refresh, multi-profile CRUD, catalog/seasons/episodes/similar/search, watchlist/history/ratings/playlists, adaptive DASH/HLS + DRM + skip segments + ad breaks + concurrent-stream leases, live channels, offline download entitlements |
| **Jellyfin Server REST + WebSocket API** | `createJellyfinBackendAdapter`, `createJellyfinSocketClient`, `createServerRegistry` | Authentic `MediaBrowser` `Authorization` headers, `/System/Info/Public` discovery & multi-server registry, `/Users/AuthenticateByName`, Quick Connect, persistent `/socket` WebSocket (`ForceKeepAlive`/`KeepAlive`, backoff reconnect, `Playstate`/`GeneralCommand`/`SyncPlay`/`LibraryChanged`/`Sessions`), multi-library Views, DirectPlay vs. Transcode `/PlaybackInfo`, Trickplay, Live TV EPG + DVR, SyncPlay, Remote Cast `/Sessions`, Admin tasks/API keys/logs, Metadata/Collections REST & First-Run Setup Wizard REST |
| **Zero-Network Reference Adapter** | `createInMemoryBackendAdapter({ flavor: 'ott' \| 'jellyfin' })` | Deterministic contract implementation for offline Workbench previews, unit suites, and browser smoke tests |

All network adapters share `createJsonHttpClient` (`src/backend/httpClient.ts` + `src/backend/httpRetry.ts`), providing:
- **Single-flight 401 refresh & replay** so concurrent expired-token requests trigger only one refresh call.
- **Exponential backoff with full jitter & `Retry-After` honoring** on `408`, `429`, `500`, `502`, `503`, `504`, and transient network failures.

---

## Production Media, Ad & Telemetry Stack (`src/media/`)

- **MSE / EME / Native TV Playback & DRM:** `createShakaEngineAdapter` (Google Shaka Player unified DASH `.mpd` + HLS `.m3u8` + Widevine/PlayReady/FairPlay DRM tuned from `DeviceContext`), `createVideoElementDriver` (Smart TV MSE micro-gap recovery + live QoS metrics), `createTizenAvPlayDriver` (legacy Samsung Tizen 3/4 `webapis.avplay` native fallback), `createDrmController` (W3C EME negotiation + HDCP `output-restricted` / `expired`), `createFairPlayController` (Safari FPS SPC/CKC exchange + HDCP 2.2→1.4 resolution downgrade `resolveHdcpResolutionCap`), and `createOfflineLicenseManager` (EME `persistent-license` persistence & expiration).
- **Ad Standards, Consent & Observability:** Clean-room VAST 3.0/4.x (`parseVastXml`) & IAB VMAP 1.0 multi-break (`parseVmapXml`) parsers, bidirectional SSAI stitched-timeline + seek-lock (`createSsaiTimeline`), DI Google IMA (`createImaSdkAdapter`), IAB OMID viewability (`createOmidViewabilityAdapter`), TrueX opt-in (`createTruexAdAdapter`), Google PAL nonce (`createPalNonceAdapter`), VAST quartile/skip manager (`createAdBreakManager`), GDPR TCF v2.2 / OneTrust CMP consent manager (`createConsentManager`), and consent-gated Sentry/Datadog/Mux/Segment adapters (`createObservabilitySinks`).
- **Stream Reliability & Telemetry:** Automated concurrent-stream lease keep-alive plugin (`createStreamKeepAlivePlugin` with `409` eviction & stop/unload release), Mux/OTel-style batched QoE beacon transport (`createQoeBeaconTransport` with retry + unload-safe `navigator.sendBeacon`), and online/offline connectivity monitor (`createNetworkMonitor`).
- **Trickplay, DeviceProfile & Subtitles:** Binary `.bif` parser (`parseBif`, `buildBifBuffer`) with leak-free JPEG `Blob`/`ObjectURL` scrubbing (`createBifThumbPreview`), Jellyfin 10.9+ tiled JPEG Trickplay sprite resolver (`resolveTrickplaySpritePosition`), dynamic `MediaCapabilities`/`canPlayType` Jellyfin `DeviceProfile` prober (`probeBrowserDeviceProfile`), zero-upfront-cost lazy WASM `libass` (`JASSUB`) loader (`createLazyJassubBridge`, `SAMPLE_ASS_SUBTITLE_TRACK`, `SbcVideoPlayer.assBridge` sync + disconnect teardown) with `±ms` delay offset (`applySubtitleDelayOffset`), public Shaka DASH/HLS demo streams (`PUBLIC_SHAKA_DEMO_STREAMS`), dual subtitle merger (`mergeDualSubtitleCues`), Jellyfin 10.10+ MediaSegments normalizer (`normalizeMediaSegments`), external player intents (`buildExternalPlayerUrl` for VLC/MPV/Infuse), and XSS-sanitized WebVTT/SRT/ASS parser (`parseSubtitles`).
- **Ecosystem Controllers & Binary Book Decoders:** `createPlaybackEngine`, `createAudioQueue`, `createSyncPlayController`, `createDownloadManager`, `createCastController`, plus clean-room zero-dependency binary archive decoders (`parseZipArchive`, `decodeCbzArchive`, `decodeEpubArchive`, `decodePdfDocument`, `decodeBookArchive`) with ZIP-slip protection, `DecompressionStream('deflate-raw')` support, optional DI `epubjsAdapter`/`pdfjsAdapter` hooks, and leak-free `SbcBookReader.loadArchive()` ObjectURL cleanup on disconnect.

---

## 67 Modular Web Components & 14 `@openwebclient/*` Workspace Packages

Every workspace package under `packages/` ships its own standalone `README.md` with complete Configuration & Data Contract tables ([RFC-001 Section 10.10 — Data Contract Hygiene](https://github.com/bbcawodu/engineering-rfcs)):

| Workspace Package | Layer & Responsibility | Docs & Data Contract |
| :--- | :--- | :--- |
| **`@openwebclient/core`** | EventBus, ReactiveStore, ClientRouter, I18n, FeatureFlags, Multi-Armed Bandits, SDUI Layout Engine, Consent, OpsSignals, ViewportReclaimer, SSR & Safe Storage | [README](./packages/core/README.md) |
| **`@openwebclient/platform`** | 14-target `DeviceContext`, Spatial DOM & LRUD/Gamepad Input, Tizen Media Keys, App Lifecycle Guard, Screen Wake Lock, OEM Billing & TTS | [README](./packages/platform/README.md) |
| **`@openwebclient/backend-contract`** | DI `MediaBackendContract`, resilient JSON HTTP client, retry/backoff, `ServerRegistry`, catalog fixtures & contract test harness | [README](./packages/backend-contract/README.md) |
| **`@openwebclient/backend-jellyfin`** | Live Jellyfin `10.9+/10.10+` REST + `/socket` WebSocket adapter, `MediaBrowser` auth, SyncPlay & dynamic `DeviceProfile` | [README](./packages/backend-jellyfin/README.md) |
| **`@openwebclient/backend-ott`** | Commercial OTT REST adapter with single-flight `401` refresh, terminal `4xx` vs. transient `5xx`/`429` isolation & revoke-before-delete logout | [README](./packages/backend-ott/README.md) |
| **`@openwebclient/media-core`** | `PlaybackEngine`, Focus-Intent & Next-Episode Predictive Pre-Warmer, QoE Beacons (ring-buffered), Stream Keep-Alive, BIF, ASS/JASSUB & VLC Stream Resolver | [README](./packages/media-core/README.md) |
| **`@openwebclient/media-shaka`** | Shaka Player DASH/HLS adapter, 0ms Prefetch Cache Hook, EME DRM (bounded teardown + clock-skew detection), FairPlay cert rotation, HDCP caps & Tizen AVPlay | [README](./packages/media-shaka/README.md) |
| **`@openwebclient/media-ads`** | Clean-room VAST 3.0/4.x, IAB VMAP 1.0, SSAI stitched timeline + seek-lock, Google IMA, IAB OMID, TrueX & Google PAL nonce | [README](./packages/media-ads/README.md) |
| **`@openwebclient/media-books`** | Zero-dependency ZIP/CBZ/EPUB/PDF archive decoders with ZIP-slip protection and leak-free `ObjectURL` cleanup | [README](./packages/media-books/README.md) |
| **`@openwebclient/ui-kit`** | `BaseElement` (universal teardown + live kill-switches), RFC-005 Display Matrix, `<sbc-layout-inspector>`, `canPlayAmbientPreview` gate, 5 cinema theme presets, tokens & 20 atomic/primitive/inspector `<sbc-*>` elements | [README](./packages/ui-kit/README.md) |
| **`@openwebclient/ui-player`** | 6 player elements (`sbc-video-player`, `sbc-content-rating-bug`, `sbc-live-badge`, `sbc-skip-button`, `sbc-qos-hud`, `sbc-source-launcher`) with one-shot intro skip | [README](./packages/ui-player/README.md) |
| **`@openwebclient/ui-catalog`** | 26 discovery, gated ambient hero previews (`sbc-hero`), SDUI page renderer (`sbc-sdui-page`), account/auth, multi-server, profile, paywall, compliance & virtualized 10,000-item `sbc-recycler-rail` elements | [README](./packages/ui-catalog/README.md) |
| **`@openwebclient/ui-ecosystem`** | 14 ecosystem vertical elements (Live TV EPG/DVR, SyncPlay, Music Hub, Book/Manga Reader, Photo Viewer, Downloads, Cast, 8-Tab Admin & Setup Wizard) | [README](./packages/ui-ecosystem/README.md) |
| **`@openwebclient/all`** | Convenience umbrella re-exporting all 13 packages + `registerAllComponents()` / 66-tag `COMPONENT_REGISTRY` | [README](./packages/all/README.md) |

---

## Smart TV Performance & Zero-Leak Benchmarks (`npm run bench:tv`)

Measured directly from compiled `packages/*/dist/` ES modules via `zlib.gzipSync` (level 9, unminified) and enforced in CI by `scripts/benchmark-tv-budgets.ts` + `packages/media-core/src/__tests__/tvBenchmarksAndJassub.test.ts`:

| Domain / Gate | Measured (`packages/*/dist/`) | CI Budget / Cap | Status |
| :--- | :--- | :--- | :--- |
| **`@openwebclient/core`** *(49 files — EventBus, Store, Router, I18n, Consent, Bandits, SDUI, SW/SSR)* | **29.77 KB gzip** *(114.68 KB raw)* | `<= 30 KB` | Pass |
| **`@openwebclient/platform`** *(69 files — 14 TV/Console profiles, SpatialNav, Input, Wake Lock, Lifecycle)* | **18.66 KB gzip** *(96.20 KB raw)* | `<= 25 KB` | Pass |
| **`core + platform`** *(combined runtime foundation)* | **48.43 KB gzip** | `<= 55 KB` | Pass |
| **`backend-*`** *(32 files — Contract, OTT, Jellyfin REST + `/socket`, InMemory)* | **24.69 KB gzip** *(109.17 KB raw)* | Tracked | Pass |
| **`media-*`** *(81 files — Shaka/MSE, Multi-CDN/ABR, Prefetch, FairPlay, VAST/VMAP/IMA/OMID, BIF, JASSUB, CBZ/EPUB/PDF)* | **42.99 KB gzip** *(178.68 KB raw)* | Tracked | Pass |
| **`ui-*` + `all`** *(134 files — all 67 zero-framework `sbc-*` Web Components + Display Matrix + Layout Inspector)* | **102.97 KB gzip** *(457.55 KB raw)* | Tracked | Pass |
| **Full Library** *(all 363 files across 14 packages, 0 React / 0 Vue)* | **217.39 KB gzip** *(956.27 KB raw)* | `<= 230 KB` | Pass |
| **10,000-Item Recycler Window (`computeVirtualWindow`)** | **`<= 14` DOM nodes** across 50 scroll hops | `<= 14 nodes` | Pass |
| **BIF Scrubbing & `JASSUB` Worker Teardown (50 Cycles)** | **`0` leaked ObjectURLs / `1` worker dispose on disconnect** | `0` leaks | Pass |

---

## Supported Platforms & Browsers

| Device Class | Targets (`src/platform/`) | Input Modes | Packaging / Hosting |
| :--- | :--- | :--- | :--- |
| **Desktop & Mobile Browsers** | `desktop-web` (Chrome, Firefox, Safari, Edge), `mobile-web` (iOS Safari, Android Chrome) | Pointer, Touch, Keyboard | Hosted HTTPS SPA (root or subpath `/previews/pr-*`) |
| **Smart TVs & Operator STBs** | `tizen` (Samsung), `webos` (LG), `vidaa` (Hisense), `vizio`, `sky`, `titanos`, `firebolt` (Comcast/RDK), `vewd`, `fetchtv`, `claro` | TV Remote LRUD, Spatial DOM Focus, Media Keys, OEM Hooks/TTS | Hosted HTTPS or Packaged `file://` hash routing |
| **Game Consoles** | `playstation`, `xbox` | W3C Gamepad API, Spatial DOM Focus | Hosted HTTPS or Console WebView |

---

## Strict Delegation to `build-once-spa-platform`

Only browser runtime packages (`@build-once-spa/runtime-base-path`, `shaka-player`) ship in `dependencies`; all bundler, CI verification, and publishing tools stay strictly in `devDependencies` (with `"sideEffects": false` and `./legacy` ES2017 exports):

| Platform Requirement | Consumed Package / Workflow | Dependency Scope | Integration Point |
| :--- | :--- | :--- | :--- |
| Runtime base-path, subpath stripping, asset URLs & packaged `file://` TV fallback | `@build-once-spa/runtime-base-path` | `dependencies` *(runtime)* | `src/core/router/createClientRouter.ts`, `src/platform/deviceContext.ts`, `src/components/primitives/SbcAppVersion.ts` |
| Synchronous `<head>` bootstrap & `<base href>` injection | `@build-once-spa/vite` | `devDependencies` *(build)* | `scripts/build-workbench.mjs` |
| `version.json` stamping, split-cache deploy plans, live HTTP + Chromium smoke checks, PR quality gate | `@build-once-spa/deploy-cli` | `devDependencies` *(CI/test)* | `scripts/build-workbench.mjs`, `package.json`, `tests/components.test.ts` |
| Topological npm package publishing, `.npmrc` rendering & injectable registry checks | `@build-once-spa/npm-publisher` | `devDependencies` *(publish)* | `scripts/prepare-component-packages.ts`, `package.json`, `.github/workflows/publish-packages.yml` |
| Ephemeral per-PR HTTPS previews, immutable releases & component package publishing | `build-once-spa/Build-Once-SPA-Platform/.github/workflows/{spa-preview-release,npm-publish}.yml@main` | `CI workflow_call` | `.github/workflows/preview-release.yml`, `.github/workflows/publish-packages.yml` |

---

## Documentation

- [Visual Walkthrough & Demo Guide (`DEMO.md`)](DEMO.md) — verified Workbench screenshots (`/` vs `/previews/pr-142/`), dual-backend DI & 14-package publish walkthroughs
- [Architecture Guide](docs/architecture.md) — layered architecture, reactive store, EventBus plugins, DI adapters, and playback/ad/QoE pipelines
- [Directory Structure](docs/directory-structure.md) — annotated map of `src/`, `workbench/`, `scripts/`, and `tests/`
- [Testing & CI Guide](docs/testing-and-ci.md) — unit/contract suites, headless Chromium smoke checks, and RFC-001 quality gates
- [Localization Guide](docs/localization.md) — built-in locales, pluralization, RTL `ar-SA` support, and adding translations
- [Contributing Guidelines](CONTRIBUTING.md) — TypeScript strictness, RFC-001 modularity rules, and PR requirements
- [Security Policy](SECURITY.md) — vulnerability reporting, PoC standards, and security boundaries
- [Code of Conduct](CODE_OF_CONDUCT.md) — community participation standards

---

## Where to Go Next

- **Status:** You have the library overview, component taxonomy, and package architecture.
- **Next Logical Steps:** [**🎬 Visual Walkthrough & Boundary Proof (`DEMO.md`) →**](./DEMO.md) &nbsp;·&nbsp; [**🧭 Codebase Tour →**](./CODEBASE_TOUR.md) &nbsp;·&nbsp; [**🤝 Contributing Guide →**](./CONTRIBUTING.md)
