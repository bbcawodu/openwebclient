<div align="center">

# @openwebclient/media-core

**Zero-Shaka playback controller, BIF/Trickplay, subtitles, QoE beacons, stream keep-alive, plugins & watchers.**

![Version](https://img.shields.io/badge/version-0.1.6-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Many streaming features—playback state machines, stream-concurrency leases, watch-history checkpoints, QoE beacons, BIF/Trickplay scrubbing, WebVTT/SRT/ASS subtitles, and VLC/YouTube network stream resolution—do not need to pay the bundle cost of Shaka Player. `@openwebclient/media-core` ships the entire zero-Shaka media control plane as modular, tree-shakeable TypeScript primitives.

- **Package Directory:** `packages/media-core/`
- **Dependencies:** `@openwebclient/backend-contract`, `@openwebclient/core`, `@openwebclient/platform`

## Install

```bash
npm install @openwebclient/media-core
```

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **QoE** = Quality of Experience telemetry (stalls, bitrate shifts, gap jumps) · **BIF** = Roku Base Index Frame binary format holding JPEG scrubbing thumbnails · **ASS / `libass`** = Advanced SubStation Alpha styled subtitle scripts (used heavily in anime) · **Concurrent-Stream Lease** = server heartbeat proving how many simultaneous streams an account is running.

### Playback Engine & Lifecycle Plugins

| Interface / Factory | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `CreatePlaybackEngineOptions` | `deviceContext` | `Pick<DeviceContext, 'playbackProfile'> \| null` | `undefined` | Seeds initial playback capabilities; engine remains framework- and DOM-free. |
| `CreatePlaybackEngineOptions` | `eventBus` | `EventBus \| null` | `null` | Emits `player:loaded`, `player:play`, `player:pause`, `player:timeupdate`, `player:seek-blocked`, `player:concurrency-limit`. |
| `CreatePlaybackEngineOptions` | `store` | `ReactiveStore \| null` | `null` | Dispatches `PLAYHEAD/UPDATE` on state transitions. |
| `CreatePlaybackEngineOptions` | `maxConcurrentStreams` | `number` | `4` | Fallback concurrency ceiling when `playbackInfo.maxConcurrentStreams` is omitted. |
| `CreateQoeBeaconTransportOptions` | `endpointUrl` | `string` | **Required** | Throws `TypeError` if omitted or empty. |
| `CreateQoeBeaconTransportOptions` | `batchSize` | `number` | `10` | Automatically calls `flush()` once queued events reach `batchSize`. |
| `CreateQoeBeaconTransportOptions` | `flushIntervalMs` | `number` | `15000` | Periodic background flush cadence in ms. |
| `CreateQoeBeaconTransportOptions` | `maxRetries` / `baseDelayMs` | `number` / `number` | `2` / `200` | Exponential backoff retries via `computeBackoffDelayMs()`; posts JSON with `keepalive: true`. |
| `CreateQoeBeaconTransportOptions` | `fetchImpl` / `sendBeaconImpl` | DI functions \| `null` | Global `fetch` / `navigator.sendBeacon` | Unload flushes (`flush({ useBeacon: true })`) prefer `sendBeaconImpl` before `fetchImpl`. |
| `CreateQoeBeaconTransportOptions` | `sleepImpl` / `windowRef` | DI sleep / `Window` subset \| `null` | `defaultSleep` / global `window` | Subscribes to `playback:stall`, `playback:recovered`, `playback:gap-jumped`, `playback:bitrate-changed`, `playback:evicted`, `playback:error`, `drm:error`. |
| `StreamKeepAlivePluginConfig` | `renewLease` | `(args) => Promise<StreamLeaseResult>` | **Required** | Throws `TypeError` if not a function. Renews active lease on `intervalMs`. |
| `StreamKeepAlivePluginConfig` | `releaseLease` | `(args) => Promise<unknown> \| void` | `undefined` | Best-effort release invoked on stop/unload (`pagehide`/`beforeunload`). |
| `StreamKeepAlivePluginConfig` | `intervalMs` | `number` | `30000` | Heartbeat interval in ms (falls back to `30000` if non-finite). |
| `StreamKeepAlivePluginConfig` | `errorManager` / `windowRef` | `ErrorManager \| null` / `Window` subset \| `null` | `undefined` / global `window` | Reports `BEX-STREAM-LIMIT-REACHED` on `409` or `{ ok: false }` eviction. |
| `WatchHistoryPluginConfig` | `reportProgress` | `(args) => Promise<unknown> \| unknown` | **Required** | Throws `TypeError` if not a function; deduplicates whole-second checkpoints (`flooredSecond <= 0` or unchanged skipped). |
| `WatchHistoryPluginConfig` | `intervalMs` / `windowRef` | `number` / `Window` subset \| `null` | `30000` / global `window` | Periodic checkpoint flush plus single-shot unload flush. |
| `SkipCuesPluginConfig` | `fetchSkipCues` | `(contentId: string) => Promise<SkipSegment[] \| unknown>` | **Required** | Throws `TypeError` if not a function; filters out cues with non-finite timestamps or `endSec >= durationSec`. |

### Subtitles, Lazy WASM `libass`, BIF & Universal Network Streams

| Interface / Factory | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `createAssSubtitleRenderer(options)` | `factory` | `((assContent: string) => LibassRendererInstance) \| null` | `null` | Selects `'wasm-libass'` backend when provided, `'dom-fallback'` otherwise; `setDelayOffsetMs()` clamps to `-30000..30000` ms. |
| `LazyJassubOptions` | `video` / `loadConstructor` | `HTMLVideoElement \| null` / `() => Promise<JassubConstructorLike \| null>` | `null` / `undefined` | Zero upfront bundle cost; missing `video`, missing `loadConstructor`, or rejected import falls back cleanly to `'dom-fallback'`. |
| `LazyJassubOptions` | `workerUrl` / `wasmUrl` / `fonts` | `string` / `string` / `ReadonlyArray<string>` | `undefined` | Forwarded to dynamically constructed `jassub` worker when loaded. |
| `buildBifBuffer(frames, options)` | `timestampMultiplierMs` | `number` | `1000` | Milliseconds per frame index in generated binary `.bif` header. |
| `ResolveNetworkStreamOptions` | `streamGatewayUrl` | `string \| null` | `undefined` | HTTP(S) HLS/DASH remux gateway template (replaces `{url}` or appends `?source=<encoded>`). |
| `ResolveNetworkStreamOptions` | `autoplay` / `origin` | `boolean` / `string \| null` | `false` / `undefined` | Controls YouTube privacy-enhanced iframe embed parameters. |
| `PrefetchCoordinatorOptions` (`createPrefetchCoordinator`) | `dwellMs` / `ttlMs` / `maxPreconnectOrigins` | `number` / `number` / `number` | `180` / `30000` / `6` | Dwell debounce before focus-intent prefetching (zero fetches during fast D-pad scrolling), LRU freshness TTL, and deduplicated `<link rel="preconnect">` origin cap. |
| `PrefetchCoordinatorOptions` (`createPrefetchCoordinator`) | `lowMemoryMode` / `maxBytes` | `boolean` / `number` | `false` / `4 MB` (TV) or `16 MB` (desktop) | Strictly bounds LRU cache bytes (`createBoundedPrefetchCache`) evicting oldest entries on overflow and cancelling in-flight focus fetches via `AbortController` on blur/destroy. |

### Resolution Precedence & Failure Modes

- **Concurrency Ceiling Precedence (`createPlaybackEngine.load`):** `playbackInfo.maxConcurrentStreams` > `CreatePlaybackEngineOptions.maxConcurrentStreams` (`4`). Exceeding limit sets `status: 'error'` and emits `player:concurrency-limit`.
- **Ad-Break Seek Lock:** Calling `seek()`, `play()`, or `pause()` while `status === 'ad-break'` is blocked (`seek()` emits `player:seek-blocked` with `{ reason: 'ad-break-active' }`).
- **Stream Keep-Alive Eviction (`409` or `{ evicted: true }`):** Immediately stops heartbeat timer, emits `player:concurrency-limit` + `playback:evicted`, and reports a business restriction error (`BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED`, route `/watch/<itemId>`) without triggering technical crash alerts.
- **Network Stream Security & Protocol Classification (`resolveNetworkStream`):**
  - Throws `TypeError` on empty URLs, unsafe schemes (`javascript:`, `data:`, `vbscript:`, `file:`), or schemes outside the 22 `SUPPORTED_VLC_PROTOCOLS`.
  - Non-HTTP VLC protocols (`rtsp`, `rtmp`, `srt`, `rtp`, `udp`, `mms`, `smb`, `ftp`, `sftp`, `nfs`) return `requiresGateway: true` with `gatewayGuidance` unless `streamGatewayUrl` is supplied.
- **Subtitle XSS Sanitization (`parseSubtitles`):** Strips HTML tags (`<[^>]+>`) and ASS override tags (`{\...}`), rejecting cues where `endSec <= startSec`.
- **BIF Validation (`parseBif`):** Throws `Error` if buffer is smaller than header+index or fails BIF magic-byte validation.

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/media-core`.

- **Opt-In Media Modules:** [`@openwebclient/media-shaka` →](../media-shaka/README.md) · [`@openwebclient/media-ads` →](../media-ads/README.md) · [`@openwebclient/media-books` →](../media-books/README.md)
- **Player UI:** [`@openwebclient/ui-player` →](../ui-player/README.md) · [Workspace Root `README.md` →](../../README.md)
