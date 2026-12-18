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

### Resolution Precedence & Failure Modes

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
