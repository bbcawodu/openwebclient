<div align="center">

# @openwebclient/media-shaka

**Opt-in Shaka MSE/EME engine, FairPlay/HDCP/offline DRM & Tizen AVPlay hardware driver.**

![Version](https://img.shields.io/badge/version-0.1.7-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Adaptive streaming across desktop browsers, Safari FairPlay, and low-RAM Smart TVs requires platform-tuned Shaka ABR/buffer configs, micro-gap recovery, EME license exchange, HDCP resolution downgrades, and legacy Tizen `webapis.avplay` fallbacks. `@openwebclient/media-shaka` bundles these opt-in drivers behind clean DI contracts.

- **Package Directory:** `packages/media-shaka/`
- **Dependencies:** `@openwebclient/core`, `@openwebclient/media-core`, `@openwebclient/platform`, `shaka-player`

## Install

```bash
npm install @openwebclient/media-shaka
```

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **MSE / EME** = W3C Media Source Extensions (adaptive DASH/HLS playback) and Encrypted Media Extensions (Widevine/PlayReady/FairPlay DRM) · **ABR** = Adaptive Bitrate switching · **HDCP** = High-bandwidth Digital Content Protection governing max output resolution (4K vs. 1080p vs. 720p) · **AVPlay** = Samsung Tizen native hardware media API for legacy Tizen 3/4 TVs.

### `CreateVideoElementDriverOptions`, `CreateShakaAdapterOptions` & `buildShakaConfig`

| Interface / Function | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `CreateVideoElementDriverOptions` | `videoElement` | `VideoElementLike` | **Required** | Throws `Error('createVideoElementDriver requires a videoElement.')` when omitted. |
| `CreateVideoElementDriverOptions` | `deviceContext` | `Pick<DeviceContext, 'playbackProfile'> \| null` | `null` | Fallback profile: `{ maxBitrateKbps: 12000, bufferGoalSec: 20, gapJumpToleranceSec: 0.8, lowMemoryMode: false }`. |
| `CreateVideoElementDriverOptions` | `eventBus` | `EventBus \| null` | `null` | Emits `video:timeupdate`, `playback:gap-jumped`, `playback:stall`, `playback:recovered`, `player:shaka-error`, `player:abr-switch`, `player:tracks-changed`. |
| `CreateVideoElementDriverOptions` | `shakaModule` | `ShakaModuleLike \| null` | `null` | Explicit Shaka module override; otherwise resolved via `globalThis.shaka` or dynamic `import('shaka-player')`. |
| `CreateVideoElementDriverOptions` | `shakaFactory` / `dashFactory` / `hlsFactory` | `EngineFactoryFn \| null` | `null` | Custom engine factory hooks registered ahead of default Shaka engine. |
| `CreateVideoElementDriverOptions` | `useShakaByDefault` | `boolean` | `true` | Auto-registers `createShakaStreamEngine({ shakaModule })` for adaptive DASH/HLS manifests when `shakaFactory` is not provided. |
| `CreateShakaAdapterOptions` | `videoElement` / `streamUrl` | `VideoElementLike` / `string` | **Required** | Both throw `Error` if omitted. |
| `CreateShakaAdapterOptions` | `profile` | `Partial<VideoCapabilityProfile>` | `{}` | Feeds `buildShakaConfig()`: `maxBitrateKbps` (`12000`), `bufferGoalSec` (`20`), `gapJumpToleranceSec` (`0.5`), `lowMemoryMode` (`false` → `rebufferingGoal: 3`, `bufferBehind: 30`, `retry.maxAttempts: 3`; `true` → `2`, `12`, `4`). |
| `CreateShakaAdapterOptions` | `drm` | `DrmConfigInput \| null` | `null` | Maps `widevineUrl` → `com.widevine.alpha`, `playreadyUrl` → `com.microsoft.playready`, `fairplayUrl` → `com.apple.fps.1_0`, merged with `drm.servers`. |

### DRM Controllers, FairPlay, Offline Licenses & Tizen AVPlay

| Factory | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `createDrmController(options)` | `deviceContext` / `eventBus` | `Pick<DeviceContext, 'playbackProfile'> \| null` / `EventBus \| null` | `null` / `null` | Emits `drm:system-selected` and `drm:license-updated`. |
| `createDrmController(options)` | `navigatorImpl` / `fetchImpl` | `DrmNavigatorLike \| null` / `DrmFetchLike \| null` | Global `navigator` / `fetch` | DI seams for EME probing (`requestMediaKeySystemAccess`) and binary license POSTs. |
| `createDrmController(options)` | `closeTimeoutMs` | `number` | `1500` | Bounded timeout racing `session.close()` and `video.setMediaKeys(null)` in `dispose()` so wedged Smart TV TEE/CDM handles never deadlock teardown or leak CDM slots. |
| `createVideoElementDriver(options)` | `fallbackMutedAutoplay` / `maxGapJumpsPerWindow` / `stallTimeoutMs` | `boolean` / `number` / `number` | `false` / `3` / `0` (disabled unless set) | Surfaces `video:autoplay-blocked` (with optional muted retry emitting `video:autoplay-muted-fallback`), caps consecutive MSE gap-jumps per 10s window, and emits `video:stall-timeout` when hardware decoders freeze. |
| `probeSupportedKeySystem(opts)` | `preferredSystems` | `readonly string[]` | `deviceContext.playbackProfile.drmSystems` or `['com.widevine.alpha']` | Ordered fallback list of EME key systems probed sequentially. |
| `probeSupportedKeySystem(opts)` | `videoContentType` / `audioContentType` | `string` | `'video/mp4; codecs="avc1.640028"'` / `'audio/mp4; codecs="mp4a.40.2"'` | Passed in EME `initDataTypes: ['cenc']` capability probe. |
| `probeSupportedKeySystem(opts)` | `robustness` | `string` | `'SW_SECURE_CRYPTO'` (`lowMemoryMode: true`) else `'SW_SECURE_DECODE'` | Video capability robustness level; audio defaults to `'SW_SECURE_CRYPTO'`. |
| `createFairPlayController(options)` | `certificateUrl` / `licenseUrl` / `certTtlMs` | `string` / `string` / `number` | **Required** / **Required** / `21_600_000` (6h) | `fetchAppCertificate()` caches binary FPS cert with TTL expiry and exposes `clearCertificateCache()`; `exchangeSpcForCkc()` auto-refreshes the cert and retries once on `401`/`403`/`412` rotation failures. |
| `detectClockSkewMs(dateHeader, nowMs, thresholdMs)` | `thresholdMs` | `number` | `60_000` (60s) | Compares HTTP `Date` header against local device epoch during DRM license exchange and emits `drm:clock-skew-detected` when Smart TV cold-boot RTC drift exceeds threshold. |
| `wrapShakaRequestWithPrefetchCache(cache, loader)` | `cache` / `fallbackLoader` | `PrefetchCacheLookupLike \| null` / `(uri: string) => Promise<T>` | `null` / **Required** | Short-circuits Shaka manifest/init-segment network fetches with `0ms` synchronous hits from `createPrefetchCoordinator()` when cached bytes are fresh (`fromCache: true`), falling back cleanly on miss. |
| `createMultiCdnSteeringEngine(options)` | `pathways` / `cooldownMs` / `consecutiveErrorFailover` | `readonly CdnPathwayConfig[]` / `number` / `number` | **Required** / `15000` / `2` | Scores CDN pathways by rolling TTFB, error rate, CMSD throughput (`parseCmsdHeaders`) & stalls; switches mid-stream with anti-flap hysteresis and supports HLS/DASH Content Steering manifest refresh (`refreshSteeringManifest()`). |
| `createCustomAbrController(options)` | `maxBitrateKbps` / `hdcpVersion` / `safetyFactor` / `switchIntervalMs` | `number` / `HdcpVersion` / `number` / `number` | `Infinity` / `'hdcp-2.2'` / `0.85` / `4000` | Dual-EWMA (fast/slow) throughput estimator blended with BOLA buffer-occupancy utility, rebuffer stall-penalty damping, CMSD `mb` cap, and Smart TV + HDCP resolution/bitrate caps. |
| `createFairPlayController(options)` | `headers` / `fetchImpl` | `Record<string, string>` / `FairPlayFetchLike` | `{}` / global `fetch` | Custom auth headers merged onto cert and CKC requests. |
| `createOfflineLicenseManager(options)` | `storage` | `PersistedStorage \| null` | `null` | Persists `OfflineLicenseRecord[]` under `'drm:offline-licenses'` and prunes entries where `expiresAtMs <= Date.now()`. |
| `createTizenAvPlayDriver(options)` | `avplay` / `eventBus` | `TizenAvPlayApiLike \| null` / `EventBus \| null` | `null` / `null` | Emits `avplay:buffering`, `avplay:buffering-progress`, `avplay:timeupdate`, `avplay:ended`, `avplay:error`. |
| `createTizenAvPlayDriver(options)` | `displayRect` | `{ x: number; y: number; width: number; height: number }` | `{ x: 0, y: 0, width: 1920, height: 1080 }` | Applied via `avplay.setDisplayRect()` during `load()`. Also exposes `suspend()` / `restore()` for Tizen visibility lifecycle and guards `stop()`/`close()` against `INVALID_STATE` exceptions. |

### Resolution Precedence & Failure Modes

- **Shaka Module Resolution (`resolveShakaModule`):** Explicit `shakaModule` option > `globalThis.shaka` > dynamic `import('shaka-player')` > `null` (clean fallback when not installed).
- **Stream Engine Selection Precedence (`attachStreamToVideo`):** Caller `engines[]` > `dashFactory` (when `format === 'dash'`) > `hlsFactory` (when `format === 'hls'`) > `shakaFactory` > default `createShakaStreamEngine` (when `useShakaByDefault === true` and manifest is adaptive) > native HTML5 `<video>.src`.
- **DRM Key-System Fallback & Error Codes:**
  - `probeSupportedKeySystem()` iterates `preferredSystems` in order, returning `{ supported: false, reason }` if none succeed.
  - `attachToVideo()` throws `CodedError` with `code = 'DRM_UNSUPPORTED'` if probing fails, or `code = 'DRM_LICENSE_HTTP_<status>'` when the license server returns non-`2xx`.
- **HDCP Resolution Downgrade Caps (`resolveHdcpResolutionCap`):**
  - `'hdcp-2.2'` → `2160p` / `25000 Kbps` (`downgraded: false`)
  - `'hdcp-1.4'` → `1080p` / `8000 Kbps` (`downgraded: true`)
  - `'none'` → `720p` / `3500 Kbps` (`downgraded: true`)
- **Tizen AVPlay Errors:** Calling `load()` when `avplay` is `null` throws `Error('Tizen AVPlay API is not available on this host')`; reloading an already-opened stream automatically calls `stop()` and `close()` before `open()`.

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/media-shaka`.

- **Related Packages:** [← `@openwebclient/media-core`](../media-core/README.md) · [`@openwebclient/media-ads` →](../media-ads/README.md) · [`@openwebclient/ui-player` →](../ui-player/README.md)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Architecture Overview →](../../docs/architecture.md) · [Visual Demo →](../../DEMO.md)
