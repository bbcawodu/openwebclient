<div align="center">

# Codebase Tour — `shared-browser-client-components`

**10-minute guided map for new engineers: zero-framework core primitives, quarantined 14-target platform capabilities, DI backends, pluggable streaming engines, and 60 `<sbc-*>` Web Components.**

[<kbd>&nbsp;Back to README&nbsp;</kbd>](./README.md) [<kbd>&nbsp;Architecture&nbsp;</kbd>](./docs/architecture.md) [<kbd>&nbsp;Directory Map&nbsp;</kbd>](./docs/directory-structure.md) [<kbd>&nbsp;Demo&nbsp;</kbd>](./DEMO.md)

</div>

---

## 1. The 60-Second Mental Model

1. **Strict unidirectional layers:** `src/core/` (pure primitives) -> `src/platform/` (quarantined OEM/device/input layer) -> `src/backend/` (DI `MediaBackendContract`) & `src/media/` (pluggable `AdaptiveStreamEngine` + DRM + Ads + Books) -> `src/components/` (60 `<sbc-*>` Custom Elements).
2. **Zero platform or vendor leaks in UI:** Components never inspect `navigator.userAgent`, vendor globals, or raw backend DTOs—they read normalized capability profiles, emit `CustomEvent`s, and communicate laterally over scoped `EventBus` channels.
3. **14 consumer-oriented `@openwebclient/*` packages:** [`src/packaging/packageSpecs.ts`](./src/packaging/packageSpecs.ts) slices domains into opt-in packages (`@openwebclient/core`, `@openwebclient/backend-{contract,jellyfin,ott}`, `@openwebclient/media-{core,shaka,ads,books}`, `@openwebclient/ui-{kit,player,catalog,ecosystem}`, `@openwebclient/all`) so consumers never pull unwanted transitive weight.

---

## 2. Read These 5 Files in Order

| Step | File | What to Look For |
| :-: | :--- | :--- |
| **1** | [`src/core/index.ts`](./src/core/index.ts) | Zero-framework `EventBus`, reactive store/signals, router, i18n, 5-tier `ErrorManager`, consent & SSR |
| **2** | [`src/platform/deviceContext.ts`](./src/platform/deviceContext.ts) | Safe-default `DeviceContext` + spread-override pattern across all 14 browser/TV/console targets |
| **3** | [`src/backend/contract.ts`](./src/backend/contract.ts) | Normalized `MediaBackendContract` + runtime conformance assertion (`assertMediaBackendContract`) |
| **4** | [`src/media/driver/streamEngineContract.ts`](./src/media/driver/streamEngineContract.ts) | Vendor-neutral `AdaptiveStreamEngine` & `StreamEngineRegistry` isolating Shaka/HLS/DASH/native `<video>` |
| **5** | [`src/components/registry.ts`](./src/components/registry.ts) | Declarative registry of all 60 `<sbc-*>` Custom Elements across 7 UI families |

---

## 3. Subsystem Deep-Dive Map

| Domain | Published Package(s) | Start Here | Key Deep Dives | Tests |
| :--- | :--- | :--- | :--- | :--- |
| **Core Primitives** | `@openwebclient/core` | [`src/core/index.ts`](./src/core/index.ts) | [`store/`](./src/core/store/index.ts), [`router/`](./src/core/router/index.ts), [`errorManager/`](./src/core/errorManager/index.ts), [`web/`](./src/core/web/index.ts) | [`src/core/__tests__/`](./src/core/__tests__/) |
| **Platform Quarantine** *(4 pillars: DeviceInfo, Input, OEM/Billing, Automation)* | `@openwebclient/platform` | [`src/platform/index.ts`](./src/platform/index.ts) | [`supportedDevices/`](./src/platform/supportedDevices/index.ts), [`input/`](./src/platform/input/index.ts), [`oemHooks/`](./src/platform/oemHooks/index.ts), [`billing/`](./src/platform/billing/index.ts) | [`src/platform/__tests__/`](./src/platform/__tests__/) |
| **Backend DI Adapters** | `@openwebclient/backend-{contract,jellyfin,ott}` | [`src/backend/index.ts`](./src/backend/index.ts) | [`jellyfin/`](./src/backend/jellyfin/index.ts), [`streamingOtt/`](./src/backend/streamingOtt/index.ts), [`inMemory/`](./src/backend/inMemory/index.ts), [`httpClient.ts`](./src/backend/httpClient.ts) | [`src/backend/__tests__/`](./src/backend/__tests__/) |
| **Media & Transport** | `@openwebclient/media-{core,shaka,ads,books}` | [`src/media/index.ts`](./src/media/index.ts) | [`driver/`](./src/media/driver/index.ts), [`shaka/`](./src/media/shaka/index.ts), [`drm/`](./src/media/drm/index.ts), [`ads/`](./src/media/ads/index.ts), [`books/`](./src/media/books/index.ts), [`plugins/`](./src/media/plugins/index.ts) | [`src/media/__tests__/`](./src/media/__tests__/) |
| **UI Web Components** | `@openwebclient/ui-{kit,player,catalog,ecosystem}` | [`src/components/index.ts`](./src/components/index.ts) | [`atoms/`](./src/components/atoms/index.ts), [`primitives/`](./src/components/primitives/index.ts), [`video-player/`](./src/components/video-player/index.ts), [`discovery/`](./src/components/discovery/index.ts), [`ecosystem/`](./src/components/ecosystem/index.ts) | [`src/components/__tests__/`](./src/components/__tests__/) |
| **Granular Packaging** | `@openwebclient/all` + 13 packages | [`src/packaging/packageSpecs.ts`](./src/packaging/packageSpecs.ts) | [`scripts/prepare-component-packages.ts`](./scripts/prepare-component-packages.ts) | [`tests/packagePublishing.test.mjs`](./tests/packagePublishing.test.mjs) |

---

## 4. Common Engineering Recipes ("Where Do I Edit?")

- **Add a new streaming transport engine (e.g., `hls.js`):** Implement [`AdaptiveStreamEngine`](./src/media/driver/streamEngineContract.ts) (see [`createShakaStreamEngine.ts`](./src/media/shaka/createShakaStreamEngine.ts) as reference) and register it via `createStreamEngineRegistry([yourEngine])`.
- **Add a new Smart TV / console target:** Add a folder under [`src/platform/supportedDevices/`](./src/platform/supportedDevices/) spreading `...initialDeviceInfoState.deviceContext` and register it in `contextGetters.ts`.
- **Add a new `<sbc-*>` Web Component:** Place it in its narrowest family under [`src/components/`](./src/components/), export from its barrel, register in [`registry.ts`](./src/components/registry.ts), and test via [`domTestHarness.mjs`](./src/components/__tests__/domTestHarness.mjs).
