<div align="center">

# Architecture Guide

**`shared-browser-client-components` — Layered modules, unidirectional reactive store, DI backends, EventBus plugins & media/ad/QoE pipeline**

[![Back to README](https://img.shields.io/badge/Docs-README-0ea5e9.svg)](../README.md)
[![Directory Structure](https://img.shields.io/badge/Docs-Directory%20Map-6366f1.svg)](./directory-structure.md)
[![Testing & CI](https://img.shields.io/badge/Docs-Testing%20%26%20CI-22c55e.svg)](./testing-and-ci.md)

[<kbd>&nbsp;README&nbsp;</kbd>](../README.md) [<kbd>&nbsp;Directory Structure&nbsp;</kbd>](./directory-structure.md) [<kbd>&nbsp;Testing & CI&nbsp;</kbd>](./testing-and-ci.md) [<kbd>&nbsp;Localization&nbsp;</kbd>](./localization.md)

</div>

<details>
<summary><b>Table of Contents</b></summary>

- [Design Principles](#design-principles)
- [Layered Module Architecture](#layered-module-architecture)
- [Core & State Architecture (`src/core/`)](#core--state-architecture-srccore)
- [Backend HTTP Resilience & DI (`src/backend/`)](#backend-http-resilience--di-srcbackend)
- [Media, Ad & QoE Pipeline (`src/media/`)](#media-ad--qoe-pipeline-srcmedia)

</details>

---

## Design Principles

`shared-browser-client-components` is structured around four strict invariants:

1. **Zero Framework Coupling:** All 60 modular UI components are standard Custom Elements (`HTMLElement` + Shadow DOM) published across 14 granular `@openwebclient/*` packages—no React, Vue, or runtime virtual DOM.
2. **Dependency-Injected Backend (`MediaBackendContract`):** Every view and media controller consumes an abstract contract (`src/backend/contract.ts`), enabling identical UI and playback stacks against both commercial OTT/SVOD APIs and Jellyfin servers.
3. **Unidirectional Reactive State & EventBus Plugins:** Application state lives in a reactive signal store (`src/core/store/`) accessed exclusively through memoized selectors; cross-cutting concerns (analytics, QoE beacons, playback telemetry, concurrent-stream leases) attach as lifecycle-managed EventBus plugins (`src/core/pluginRegistry.ts`).
4. **Platform Isolation & Build-Once Delegation:** Device detection and spatial/remote/gamepad input stay inside `src/platform/`, while base-path resolution, subpath deep-link routing, and `file://` packaged TV behavior delegate directly to `@build-once-spa/runtime-base-path`.

---

## Layered Module Architecture

```mermaid
flowchart TD
    BOSP["build-once-spa-platform (@build-once-spa/runtime-base-path, vite, deploy-cli)"]
    Core["src/core (EventBus, Store, I18n, TCF Consent, Vendor Sinks, SW/SSR/WCAG, ThemeManager, Router, Plugins)"]
    Platform["src/platform (14 Device Profiles, Input, SpatialNav, OEM Hooks/TTS, Tizen/webOS/Console IAP, Automation)"]
    Backend["src/backend (MediaBackendContract, HttpClient + Retry/401, OTT, Jellyfin REST + WebSocket, InMemory)"]
    Media["src/media (Shaka, FairPlay/HDCP/Offline DRM, Tizen AVPlay, VAST/VMAP/IMA/OMID/TrueX/SSAI/PAL, Trickplay, libass, QoE)"]
    Components["src/components (60 Modular sbc-* Components across 14 Packages)"]

    BOSP --> Core
    BOSP --> Platform
    Core --> Backend
    Core --> Media
    Platform --> Media
    Platform --> Components
    Backend --> Components
    Media --> Components
```

---

## Core & State Architecture (`src/core/`)

- **EventBus (`eventBus.ts`):** Typed pub/sub with `on`, `once`, wildcard `*`, and bounded event history for diagnostics.
- **Reactive Store (`store/`):** Signal-backed state container (`createReactiveStore`) with slice updates and memoized selectors (`createSelector`).
- **Plugin Registry (`pluginRegistry.ts`):** Manages self-registering EventBus plugins (`init` / `destroy` symmetry) such as `createAppAnalyticsPlugin`, `createPlaybackAnalyticsPlugin`, `createPlaybackTelemetryPlugin`, `createQoeBeaconTransport`, and `createStreamKeepAlivePlugin`.
- **Network Monitor (`networkMonitor.ts`):** Tracks `navigator.onLine` + browser `online`/`offline` transitions and emits `network:online` / `network:offline` events.
- **Client Router, Deep-Links & Page State (`router/`):** `createClientRouter` delegates base-path stripping, subpath asset URLs, and `file://` hash routing directly to `@build-once-spa/runtime-base-path`. `createDeepLinkCoordinator` holds cold-start deep-links (`/watch/:id?t=...`) through compliance/auth/profile/maturity gates and resumes them automatically; `createPageStateSaver` preserves per-route scroll offsets, rail indices, and spatial focus with bounded LRU eviction.
- **Compliance Gates & OEM IAP Billing (`core/complianceGate.ts`, `platform/billing/`):** `evaluateComplianceGate` enforces priority-ordered `force-update` (semver check), `session-expired`, `tos`, and `onboarding` gates. `createIapBillingAdapter` injects OEM store bridges (`tizen-checkout`, `webos-store`, `playstation-store`, `xbox-store`) with trial eligibility evaluation and QR/web fallback.

---

## Backend HTTP Resilience & DI (`src/backend/`)

`createJsonHttpClient` (`httpClient.ts` + `httpRetry.ts`) wraps `fetch` for all live backend adapters:

- **Single-Flight 401 Token Refresh:** When multiple concurrent requests receive HTTP `401`, only one `onUnauthorized()` refresh executes; queued callers wait for the shared refresh promise and replay once with the fresh bearer token.
- **Retry & Backoff:** Transient network exceptions and retryable status codes (`408`, `429`, `500`, `502`, `503`, `504`) retry with bounded exponential backoff, full jitter, and `Retry-After` header support (delta seconds or HTTP-date).

---

## Media, Ad & QoE Pipeline (`src/media/`)

- **Adaptive Playback & DRM:** `createShakaEngineAdapter` configures Google Shaka Player for both MPEG-DASH (`.mpd`) and HLS (`.m3u8`) using buffer budgets and DRM priorities derived from `DeviceContext`. `createVideoElementDriver` adds Smart TV MSE micro-gap jump recovery and live QoS snapshots, while `createDrmController` negotiates W3C EME key systems and surfaces HDCP `output-restricted` / `expired` states.
- **Ad Standards & SSAI (`src/media/ads/`):**
  - `parseVastXml`: Clean-room VAST 3.0/4.x linear XML parser (media files, click-through, skip offset, impressions, quartile tracking events).
  - `createSsaiTimeline`: Bidirectional `contentTime <-> streamTime` translator for Server-Side Ad Insertion with `resolveSeek()` mid-roll seek-lock enforcement.
  - `createPalNonceAdapter`: Dependency-injected Google Programmatic Access Library (PAL) nonce loader with graceful fallback when blocked or unavailable.
- **Concurrent-Stream Keep-Alive (`src/media/plugins/createStreamKeepAlivePlugin.ts`):** Listens to `playback:start`, `playback:stop`, and `playback:ended` on the EventBus; renews backend leases on a configurable interval, emits `BEX-STREAM-LIMIT-REACHED` on HTTP `409` / concurrency eviction, and releases leases on stop or page unload.
- **Batched QoE Beacon Transport (`src/media/plugins/createQoeBeaconTransport.ts`):** Batches QoE playback events into Mux/OTel-style payloads, flushes on threshold/timer/terminal events (`playback:ended`, `playback:error`), retries transient delivery failures with bounded queue retention, and uses `navigator.sendBeacon` on `pagehide`/`visibilitychange`.
- **Visual BIF Scrubbing & Live Lifecycle (`src/components/video-player/`, `src/components/flows/`, `src/components/ecosystem/`):**
  - `createBifThumbPreview` extracts JPEG frame slices via `parseBif`, creates `Blob` ObjectURLs for `<img id="scrub-thumb">`, and revokes previous URLs on frame change and `disconnectedCallback` to prevent Smart TV memory leaks.
  - `SbcVideoPlayer` displays timed content-rating overlays (`#rating-overlay`), live DVR behind-edge Catch-Up / `#btn-jump-live` controls, and emits `sbc-live-ended` when live broadcasts conclude.
  - `SbcEndSlate` drives post-play Up Next countdowns and Similar title transitions; `SbcLiveCountdown` renders live event scheduling states (`upcoming`, `live`, `ended`).
