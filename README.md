# Shared Browser Client Components (`shared-browser-client-components`)

> **Framework-agnostic, plain-JavaScript, event-based/reactive UI library, Dependency-Injected Backend Abstraction (`MediaBackendContract`), unified input (Pointer + Touch + Smart TV LRUD + Gamepad), `DeviceContext` capability contracts, and media/SyncPlay/Live TV/Audio/Download/Cast controllers with parity across production Streaming OTT apps (Web, Mobile, Smart TV, Console) and [`jellyfin-web`](https://github.com/jellyfin/jellyfin-web).**

MIT-licensed, boring unbranded ("OpenClient") library with **zero React and zero Vue** dependencies—built on plain ES Modules, `EventTarget`/`CustomEvent`, reactive signals, and 21 standard Web Components (`sbc-*`).

---

## Backend Dependency Injection (`src/backend/`)

Every component, controller, and consuming app interacts with an injected **`MediaBackendContract`** (`assertMediaBackendContract()`) rather than hardcoding a single vendor API:

| Adapter | Export | Parity & Capabilities |
| :--- | :--- | :--- |
| **Streaming OTT / SVOD API** | `createStreamingOttBackendAdapter` | OAuth2 password + Device PIN + QR pairing + token refresh, multi-profile CRUD, home/browse/series/seasons/episodes/similar/search, watchlist/history/ratings/playlists, adaptive DASH/HLS + DRM + skip segments + ad breaks + concurrent-stream leases, live channels, offline download entitlements |
| **Jellyfin Server REST API** | `createJellyfinBackendAdapter` | Authentic `MediaBrowser` `Authorization` headers, `/System/Info/Public`, `/Users/AuthenticateByName`, **Quick Connect**, multi-library Views, Resume & Next Up, DirectPlay vs. Transcode `/PlaybackInfo` (`DeviceProfile`), Trickplay cues, Live TV EPG + DVR Timers, **SyncPlay Watch Parties**, Remote Cast `/Sessions`, Playlists, Mark Played/Favorite, Admin `/Library/Refresh` |
| **Zero-Network Reference DI Adapter** | `createInMemoryBackendAdapter({ flavor: 'ott' \| 'jellyfin' })` | Full contract implementation for offline Workbench testing, local previews, and deterministic unit/E2E suites |

---

## How This Repo Consumes `build-once-spa-platform` (Zero Re-Implementation)

This repository **never re-implements** runtime base-path resolution, subpath deep-link rewriting, manifest stamping, S3/CloudFront deployment planning, or PR quality contracts. Every operational requirement is consumed directly from [Build-Once-SPA-Platform](https://github.com/bbcawodu/Build-Once-SPA-Platform):

| Platform Requirement | Consumed Package / Workflow | Where Used |
| :--- | :--- | :--- |
| Runtime base-path, subpath stripping, static asset URLs & packaged `file://` TV fallback | `@build-once-spa/runtime-base-path` | `src/core/router.js`, `src/platform/deviceContext.js`, `src/components/primitives.js` |
| Synchronous `<head>` bootstrap & `<base href>` injection for subpath deep links | `@build-once-spa/vite` | `scripts/build-workbench.mjs` |
| `version.json` stamping, split-cache deploy plans, live HTTP + headless Chromium verification, PR quality gate | `@build-once-spa/deploy-cli` | `scripts/build-workbench.mjs`, `package.json` |
| Ephemeral per-PR HTTPS previews & immutable release promotion | `bbcawodu/Build-Once-SPA-Platform/.github/workflows/spa-preview-release.yml@main` | `.github/workflows/preview-release.yml` |

---

## Full Client Parity Summary

- **Client Classes (`src/platform/`):** General Browsers (`desktop-web`, `mobile-web`), Smart TVs (`tizen`, `webos`, `vidaa`, `vizio`, `sky`, `titanos`), and Game Consoles (`playstation`, `xbox`) with unified Pointer + Touch + Keyboard + TV Remote LRUD + W3C Gamepad API input, plus real DOM `getBoundingClientRect()` spatial navigation & modal focus trapping (`createSpatialDomNavigator`).
- **Production Media, DRM & Ad Stack (`src/media/`):**
  - `createShakaEngineAdapter` (**Google Shaka Player** unified default MSE/EME engine for **both MPEG-DASH `.mpd` and HLS `.m3u8`** + Widevine/PlayReady/FairPlay DRM, tuned to `DeviceContext.playbackProfile`)
  - `createVideoElementDriver` (real HTML5 `<video>`, Shaka default + pluggable `dashFactory`/`hlsFactory` overrides, Smart TV MSE buffer gap-jump recovery, live QoS telemetry)
  - `createDrmController` (W3C EME Widevine/PlayReady/FairPlay negotiation, license exchange, HDCP `output-restricted` & `expired` error surfacing)
  - `parseBif` / `buildBifBuffer` (real binary `.bif` trickplay parser), `parseSubtitles` (WebVTT + SRT + ASS/SSA + XSS sanitization + style CSS), `createAdBreakManager` (VAST quartile beacons + skip-offset lockouts)
  - `createPlaybackEngine`, `createAudioQueue`, `createSyncPlayController`, `createDownloadManager`, `createCastController`
- **Localization & QR (`src/core/`):** 7 built-in locales (`en-US`, `es-419`, `fr-FR`, `de-DE`, `pt-BR`, `ja-JP`, `ar-SA` RTL + pluralization) and deterministic zero-dependency inline QR SVG generator (`renderQrSvg`).
- **26 Plain-JS Web Components (`src/components/`):** `sbc-button`, `sbc-modal`, `sbc-side-nav`, `sbc-virtual-keyboard`, `sbc-notification-center`, `sbc-app-version`, `sbc-hero`, `sbc-carousel`, `sbc-recycler-rail` (DOM virtualizer for 10,000+ items), `sbc-content-details`, `sbc-search-view`, `sbc-auth-gate` (email/PIN/QR SVG/Quick Connect), `sbc-profile-switcher`, `sbc-profile-manager` (CRUD + 4-digit Maturity PIN Gate), `sbc-paywall-plans` (trials + QR upgrade), `sbc-settings-panel`, `sbc-settings-router` (multi-tab locale/CC/privacy/legal/diagnostics), `sbc-error-screen`, `sbc-video-player` (`<video>` + live caption overlay + QoS HUD), `sbc-live-tv-guide` (EPG + DVR), `sbc-syncplay-panel`, `sbc-audio-mini-player`, `sbc-downloads-panel`, `sbc-cast-picker`, `sbc-subtitle-previewer`, `sbc-admin-dashboard`.

---

## Quick Start

```bash
npm install
npm run quality:check   # Enforces PR template contract via @build-once-spa/deploy-cli
npm run build           # Builds the plain-JS Workbench SPA + stamps version.json
npm test                # Runs unit, OTT/Jellyfin adapter contract, and headless Chromium smoke tests
npm run dev:edge        # Serves the Workbench SPA via build-once-spa-platform local edge simulator
```
