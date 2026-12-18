<div align="center">

# @openwebclient/core

**EventBus, reactive signals/store, router, i18n, error manager, consent, telemetry, PWA SW generator, SSR & WCAG audit.**

![Version](https://img.shields.io/badge/version-0.1.6-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Browser, Smart TV, and game-console apps often pull in heavy framework runtimes just to get state management, routing, localization, privacy consent, and bounded telemetry. `@openwebclient/core` provides zero-framework, strictly typed primitives with explicit ring-buffer caps, privacy-gated sinks, and deterministic teardown.

- **Package Directory:** `packages/core/`
- **Dependencies:** `@build-once-spa/runtime-base-path`

## Install

```bash
npm install @openwebclient/core
```

## Subpath Exports

- `@openwebclient/core/consent`
- `@openwebclient/core/telemetry`
- `@openwebclient/core/signals`
- `@openwebclient/core/memory`
- `@openwebclient/core/ssr`
- `@openwebclient/core/pwa`
- `@openwebclient/core/i18n`
- `@openwebclient/core/router`
- `@openwebclient/core/sdui`

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **EventBus** = in-memory pub/sub channel for decoupled modules · **BEX (`BEX-*`)** = Business Restriction Exception codes for policy gates (age/geo/tier) separated from technical crashes · **CMP / TCF v2.2** = Consent Management Platform standards gating analytics and ads · **Ring Buffer** = fixed-capacity queue that drops the oldest entry instead of leaking memory on low-RAM TVs.

### Runtime Primitives (`EventBus`, `FeatureFlags`, `I18n`, `ReactiveStore`, `ClientRouter`, `Logger`)

| Factory / Interface | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `CreateEventBusOptions` | `maxHistory` | `number` | `100` | Bounded FIFO diagnostic history retained for DevTools/tests; `emit()` throws if event `type` is empty. |
| `CreateFeatureFlagsOptions` | `defaults` | `Record<string, unknown>` | `{}` | Lowest-precedence baseline flags. |
| `CreateFeatureFlagsOptions` | `platformOverrides` | `Record<string, unknown>` | `{}` | Platform-specific overrides merged over `defaults`. |
| `CreateFeatureFlagsOptions` | `runtimeOverrides` | `Record<string, unknown>` | `{}` | Highest-precedence initial overrides merged over `platformOverrides`. |
| `CreateFeatureFlagsOptions` | `eventBus` | `EventBus \| null` | `null` | Emits `flags:updated` when `setOverride()` mutates a flag. |
| `CreateI18nOptions` | `locale` | `string` | `'en-US'` | Active BCP-47 locale; base codes `ar`, `he`, `fa`, `ur` resolve to `dir: 'rtl'`. |
| `CreateI18nOptions` | `dictionaries` | `LocaleCatalog` | `DEFAULT_LOCALES` | Merged over built-in `DEFAULT_LOCALES` (`{ ...DEFAULT_LOCALES, ...dictionaries }`). |
| `CreateI18nOptions` | `eventBus` | `EventBus \| null` | `null` | Emits locale change notifications on `setLocale()`. |
| `CreateReactiveStoreOptions<TState>` | `initialState` | `TState` | `createDefaultClientState()` | Deep-cloned via `structuredClone()` on init; read via `select()`/`getState()`. |
| `CreateReactiveStoreOptions<TState>` | `reducers` | `Record<string, StoreReducer<TState>>` | `{}` | Custom action handlers keyed by action `type`; override matching `BUILT_IN_REDUCERS`. |
| `CreateReactiveStoreOptions<TState>` | `eventBus` | `EventBus \| null` | `null` | Emits `store:<action.type>` after every `dispatch()`. |
| `CreateClientRouterOptions` | `routes` | `ReadonlyArray<RouteDefinition>` | `[]` | Ordered route table matched against subpath-stripped pathname or hash (packaged apps). |
| `CreateClientRouterOptions` | `eventBus` | `EventBus \| null` | `null` | Emits `router:change` on navigation and `resolveCurrent()`. |
| `CreateClientRouterOptions` | `runtimeGlobal` | `ResolveBasePathOptions['runtimeGlobal'] & RuntimeWindowLike` | `window` (if defined) | Injected global/window for SSR or tests; determines `basePath` and packaged-app hash routing. |
| `CreateClientRouterOptions` | `mountPatterns` | `ResolveBasePathOptions['mountPatterns']` | `undefined` | Forwarded to `@build-once-spa/runtime-base-path` for multi-environment subpath detection. |
| `createLogger(options)` | `scope` | `string` | `'openclient'` | Scope prefix (`child(sub)` produces `${scope}:${sub}`). |
| `createLogger(options)` | `minLevel` | `'debug' \| 'info' \| 'warn' \| 'error'` | `'info'` | Entries below `minLevel` rank (`10/20/30/40`) are dropped. |
| `createLogger(options)` | `sinks` | `ReadonlyArray<LogSink>` | `[]` | Fan-out sinks; throwing sinks are caught and isolated from runtime flow. |
| `createLogger(options)` | `maxHistory` | `number` | `100` | Clamped to `>= 10`; bounded in-memory log ring buffer. |

### Telemetry, Operational Signals & Viewport Memory Reclamation

| Interface | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `CreateTelemetryPipelineOptions` | `deviceContext` | `TelemetryDeviceContextLike \| null` | `null` | Populates `targetId` (default `'unknown'`) and `clientClass` (default `'browser'`). |
| `CreateTelemetryPipelineOptions` | `sinks` | `ReadonlyArray<(env: TelemetryEnvelope) => void>` | `[]` | Synchronous fan-out listeners receiving frozen envelopes. |
| `CreateTelemetryPipelineOptions` | `eventBus` | `EventBus \| null` | `null` | Optional bus hook for telemetry diagnostics. |
| `CreateTelemetryPipelineOptions` | `sessionId` | `string` | `` `sess-${Date.now().toString(36)}` `` | Attached to every emitted `TelemetryEnvelope`. |
| `CreateTelemetryPipelineOptions` | `initialContext` | `Record<string, unknown>` | `{}` | Baseline context merged under per-event `properties`. |
| `CreateTelemetryPipelineOptions` | `maxQueueSize` | `number` | `200` | Clamped to `>= 1`; oldest entry evicted when full (`droppedCount++`). |
| `CreateOpsSignalsClientOptions` | `endpointUrl` | `string \| null` | `null` | Neutral ingest URL (e.g., `/v1/ops/signals`); `null` runs in local-only snapshot mode. |
| `CreateOpsSignalsClientOptions` | `app` | `string` | `'openclient-spa'` | Application identifier included in posted batch payload. |
| `CreateOpsSignalsClientOptions` | `targetId` | `string` | `'desktop-web'` | Default device target tag on recorded signals. |
| `CreateOpsSignalsClientOptions` | `sessionId` | `string` | `` `ops-${Date.now().toString(36)}` `` | Deterministically hashed against `sampleRate` for session sampling. |
| `CreateOpsSignalsClientOptions` | `sampleRate` | `number` | `1` | `<= 0` disables all emission; `>= 1` samples 100%; `0..1` hashes `sessionId`. |
| `CreateOpsSignalsClientOptions` | `maxQueueSize` | `number` | `50` | Clamped to `>= 5`; FIFO ring-buffer cap for queued signals. |
| `CreateOpsSignalsClientOptions` | `batchSize` | `number` | `15` | Clamped to `1..maxQueueSize`; triggers automatic `flush(false)` when reached. |
| `CreateOpsSignalsClientOptions` | `flushIntervalMs` | `number` | `15000` (if `endpointUrl`) else `0` | Periodic flush interval in ms; timer is `.unref()`'d in Node runtimes. |
| `CreateOpsSignalsClientOptions` | `consentManager` | `ConsentManager \| null` | `null` | Gates all signal kinds except `'runtime_error'` on `canTrack('analytics')`. |
| `CreateOpsSignalsClientOptions` | `sendBeaconImpl` / `fetchImpl` | DI functions | `navigator.sendBeacon` / `fetch` | Unload flushes prefer `sendBeaconImpl`, falling back to `fetch(..., { keepalive: true })`. |
| `CreateOpsSignalsClientOptions` | `attachBrowserListeners` | `boolean` | `true` | Registers `pagehide`, `visibilitychange`, `error`, and `unhandledrejection` handlers; cleaned up on `destroy()`. |
| `ViewportReclaimerOptions` | `rootMargin` | `string` | `'320px 0px'` | `IntersectionObserver` hysteresis overscan band preventing thrash on micro-scrolls. |
| `ViewportReclaimerOptions` | `reclaimDelayMs` | `number` | `1200` | Clamped to `>= 0`; eviction cooldown cancelled if target re-enters viewport or `isPinned()` returns `true`. |
| `ViewportReclaimerOptions` | `observerFactory` | `(cb, init) => ViewportObserverLike` | Browser `IntersectionObserver` | DI seam for deterministic unit tests and SSR environments. |

### Consent, Persistence, PWA, SSR & Display Preferences

| Factory / Interface | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `createConsentManager(options)` | `tcfApi` / `oneTrust` | `TcfApiLike \| null` / `OneTrustLike \| null` | `null` / `null` | DI CMP hooks queried by `syncFromCmp()` (OneTrust groups `C0002`/`C0003`/`C0004`, IAB TCF v2.2 `getTCData`). |
| `createConsentManager(options)` | `initial` | `Partial<ConsentSnapshot>` | `{ gdprApplies: false, ccpaDoNotSell: false, tcString: '' }` | `necessary` is always `true`; when `gdprApplies` is `true`, non-necessary categories default `false`. |
| `createPersistedStorage(options)` | `namespace` / `schemaVersion` | `string` / `number` | `'openclient'` / `1` | Keys stored as `${namespace}:${key}`; mismatched `schemaVersion` or expired `ttlMs` auto-evicts and returns `fallback`. |
| `createPersistedStorage(options)` | `backend` | `StorageBackendLike \| null` | `localStorage` or in-memory `Map` | Quota/security exceptions are caught safely; `set()` returns `boolean`. |
| `createPwaManager(options)` | `scriptUrl` / `scope` | `string` / `string` | `'./sw.js'` / `'./'` | Base-path-relative Service Worker registration; emits `pwa:registered`, `pwa:update-ready`, `pwa:update-applied`. |
| `ServiceWorkerConfig` | `cacheVersion` / `precacheUrls` | `string` / `ReadonlyArray<string>` | Required (`'v1'` / `['./', './index.html']` fallback) | Sanitizes `cacheVersion` to `[a-zA-Z0-9._-]`; sets `CACHE_NAME = openclient-shell-${version}`. |
| `ServiceWorkerConfig` | `apiPathPrefixes` / `offlineFallbackUrl` | `ReadonlyArray<string>` / `string` | `['/api/', '/Items', '/Users', '/Sessions']` / `'./index.html'` | API routes use Network-First; static assets use Cache-First; navigations fall back to `offlineFallbackUrl`. |
| `SsrDocumentInput` | `lang` / `dir` / `scriptSrc` | `string` / `'ltr' \| 'rtl'` / `string` | `'en-US'` / `'ltr'` / `'./assets/index.js'` | Escapes `<`, `>`, `&`, `\u2028`, `\u2029` in `serializeInitialStateSafe()` to prevent XSS in inline hydration scripts. |
| `DisplayPreferences` (`createThemeManager`) | `themeId` / `density` / `backdropOpacity` / `customCss` | `BuiltInThemeId` / `'comfortable' \| 'compact'` / `number` / `string` | `'jellyfin-dark'` / `'comfortable'` / `0.35` / `''` | Presets: `'midnight'`, `'jellyfin-dark'`, `'purple-haze'`, `'high-contrast'`, `'light'`; `backdropOpacity` clamped `0..1`; `customCss` strips `</style` and caps at `16,384` chars. |
| `createExperimentEngine(options)` | `featureFlags` / `eventBus` / `rng` | `Pick<FeatureFlags, 'isEnabled'> \| null` / `EventBus \| null` / `() => number` | `null` / `null` / `Math.random` | Runs `'deterministic-ab'` (FNV-1a), `'thompson-sampling'`, `'ucb1'`, and `'epsilon-greedy'` bandits with `minExplorationFloor` (default `0.05`), `killSwitchFlag` control fallback, deduplicated `experiment:exposure`, and `experiment:reward` telemetry. |

### Server-Driven UI (SDUI) Layout Engine (`@openwebclient/core/sdui`)

> **Plain-Language Key Terms:** **Server-Driven UI (SDUI)** = rendering home/discovery layouts from a versioned JSON document instead of hardcoded client templates so merchandising and hero/rail changes ship without OEM app-store releases · **ETag (`If-None-Match`)** = HTTP fingerprint letting unchanged layout responses return a tiny `304 Not Modified` · **Stale-While-Revalidate (SWR)** = rendering the persisted layout immediately on boot while refreshing in the background · **Forward-Compatible Fallback Registry** = mapping unknown future `componentType` values to a safe `fallbackSection` or clean skip so older Smart TV binaries never crash.

| Interface / Factory | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `SduiPageDocument` | `schemaVersion` | `number` | Required (`1`) | Must match `SUPPORTED_SDUI_SCHEMA_VERSION` (`1`); unknown major versions fail validation cleanly. |
| `SduiPageDocument` | `layoutId` / `etag` | `string` / `string` | Required | Non-empty layout identifier and cache fingerprint; `ttlSeconds` (`number >= 0`, optional) overrides client `defaultTtlMs`. |
| `SduiPageDocument` | `sections` | `readonly SduiSectionNode[]` | Required | Ordered layout slots; each requires non-empty `id` and `componentType`, plus optional `props`, `actions`, `visibilityRules`, `killSwitchKey`, `experimentKey`/`variants`, and `fallbackSection` (max nesting depth `4`). |
| `SduiVisibilityRule` | `clientClasses` / `excludeClientClasses` | `readonly string[]` | `undefined` | Include/exclude device classes (e.g., `'browser'`, `'smart-tv'`, `'console'`). |
| `SduiVisibilityRule` | `requiredCapabilities` / `disableOnLowMemory` | `readonly string[]` / `boolean` | `undefined` / `false` | Requires all named capabilities (`string[]` or `Record<string, boolean>`); hides heavy slots when `lowMemoryMode` or `videoCapabilityProfile.lowMemoryMode` is `true`. |
| `SduiResolveOptions` | `capabilityContext` | `SduiCapabilityContext \| null` | `null` | Structural subset compatible with `@openwebclient/platform` `DeviceContext`. |
| `SduiResolveOptions` | `allowedComponentTypes` | `readonly string[] \| ReadonlySet<string> \| Readonly<Record<string, string>> \| null` | `null` | Allowlist of supported component types; unknown types degrade via `fallbackSection` (bounded by `maxFallbackDepth <= 3`) or skip with structured diagnostics. |
| `SduiResolveOptions` | `featureFlags` / `killSwitches` | `Pick<FeatureFlags, 'isEnabled'> \| null` / `Record<string, boolean> \| Set<string> \| null` | `null` | `featureFlags` suppresses when `isEnabled(key, true) === false`; `killSwitches` suppresses when `true` or present in `Set`. |
| `SduiResolveOptions` | `experimentEngine` / `banditArms` / `subjectId` | `Pick<ExperimentEngine, 'assign'> \| null` / `Record<string, string> \| null` / `string` | `null` / `null` / `'anonymous'` | Selects variant arm (`banditArms` takes precedence over `experimentEngine.assign()`) and merges variant `componentType`, `props`, and `actions`. |
| `SduiClientOptions` | `endpointUrl` / `fetchImpl` / `storage` | `string` / `SduiFetchImpl` / `PersistedStorage \| null` | Required / global `fetch` / `createPersistedStorage()` | Throws `TypeError` on blank `endpointUrl`; sends `If-None-Match` when cached; defaults `defaultTtlMs` to `60000` and `cacheKey` to `'sdui:layout:default'`. |
| `SduiClientOptions` | `staticFallbackDocument` | `SduiPageDocument \| null` | `null` | Last-resort offline layout returned (`source: 'static-fallback'`) when cold boot fails with no persisted cache. |

#### Before vs. After: Smart TV App-Store Resubmissions vs. JSON SDUI

*Assumptions:* 4 certified TV/console storefronts (Tizen, webOS, PlayStation, Xbox), 2 home/merchandising layout changes per month, 10–14 calendar days OEM review + ~6 eng-hrs/storefront QA/packaging per release, blended `$125/hr` engineering rate.

| Dimension | Baseline (Hardcoded Client Layouts) | Proposed (`@openwebclient/core/sdui` + `<sbc-sdui-page>`) | Delta & Trade-Offs |
| :--- | :--- | :--- | :--- |
| **Time to Ship Hero/Rail Reorder** | 10–14 days (storefront cert queue) | `< 60 s` (JSON publish + SWR/ETag refresh) | **99%+ lead-time reduction** for merchandising & seasonal promos |
| **Engineering & QA Release Effort** | ~48 eng-hrs/mo (`4 stores × 6 hrs × 2/mo`) | ~4–6 eng-hrs/mo (schema validation + JSON rollout) | **~42–44 eng-hrs/mo saved (~$5,250–$5,500/mo; ~$63K–$66K/yr)** |
| **Legacy TV Binary Resilience** | New component crashes or requires versioned API forks | Allowlist + `fallbackSection` degrades cleanly to known rails | Zero binary rebuilds; bounded fallback depth (`<= 3`) |
| **Where NOT to Adopt SDUI** | — | Do **not** use SDUI for latency-critical video player HUDs, DRM state machines, or tight 60fps animations—keep those native Web Components and reserve SDUI for page/rail composition. | Preserves strict separation between layout composition and media runtime |

### Resolution Precedence & Failure Modes

- **SDUI Resolution Precedence:** `validateSduiDocument()` schema & sanitizer -> `visibilityRules` capability check -> `killSwitchKey` suppression (`fallbackSection` or skip) -> Bandit `experimentKey`/`variants` arm merge -> `allowedComponentTypes` check (`fallbackSection` up to `maxFallbackDepth`, else skip) -> final `sanitizeSduiProps()` pass.
- **SDUI Security & XSS Invariants:** `sanitizeSduiProps()` recursively strips prototype-pollution keys (`__proto__`, `constructor`, `prototype`), inline event attributes (`on*`), raw HTML sinks (`innerHTML`, `outerHTML`, `srcdoc`, `dangerouslySetInnerHTML`), and obfuscated `javascript:` / `vbscript:` / `data:text/html` URLs.
- **SDUI Offline & Error Behavior (`createSduiLayoutClient`):** Fresh cache returns `source: 'cache-swr'` (`stale: false`); expired cache returns cached layout immediately (`stale: true`) alongside `revalidationPromise`; HTTP `304` refreshes TTL (`source: 'not-modified'`); HTTP `>= 400`, malformed JSON, or network throws never reject—they degrade cleanly to persisted cache (`source: 'cache-fallback'`) or `staticFallbackDocument` (`source: 'static-fallback'`).

- **Feature Flag Precedence:** `setOverride()` runtime mutations > `runtimeOverrides` > `platformOverrides` > `defaults` > `fallback` argument.
- **Reducer Precedence (`createReactiveStore`):** Custom `reducers[action.type]` > `BUILT_IN_REDUCERS[action.type]` > identity (`prevState`). Dispatching an action without a string `type` throws `Error`.
- **Consent Precedence (`createConsentManager`):** `necessary` always resolves to `true`; `ccpaDoNotSell: true` unconditionally forces `canTrack('advertising') === false` regardless of category toggles or OneTrust `C0004`.
- **Error Classification (`createErrorManager` & `ClientError`):** Separates policy gates (`BusinessRestrictionErrorCodes`: `BEX-MATURED-CONTENT`, `BEX-PREMIUM-REQUIRED`, `BEX-PREMIUM-DUB-REQUIRED`, `BEX-GEO-LOCATION`, `BEX-COMING-SOON-CONTENT`, `BEX-UNAVAILABLE-CONTENT`, `BEX-STREAM-LIMIT-REACHED`, `BEX-OFFLINE-UNAVAILABLE`) with `shouldAlertTechnicalOps: false` from technical faults (`ERROR_CATEGORIES`, `ErrorCodesService`, numeric `AppErrorCodes`, route `ErrorPrefixes`).
- **Plugin Lifecycle Validation (`createPluginRegistry`):** Throws `TypeError` on missing object, blank `name`, non-function `install`, or non-function `destroy`; re-registering an existing plugin name cleanly unregisters the previous instance first.
- **PWA Unavailability:** When `navigator.serviceWorker` is absent, `register()` resolves to `{ registered: false, reason: 'SERVICE_WORKER_UNSUPPORTED' }` instead of throwing.

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/core`.

- **Next Layer:** [`@openwebclient/platform` →](../platform/README.md) (14-target `DeviceContext`, spatial/gamepad input, OEM billing) · [`@openwebclient/backend-contract` →](../backend-contract/README.md) (resilient HTTP client & DI backend contract)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Architecture Overview →](../../docs/architecture.md) · [Visual Demo →](../../DEMO.md)
