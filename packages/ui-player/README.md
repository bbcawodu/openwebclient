<div align="center">

# @openwebclient/ui-player

**Composable `<sbc-video-player>` shell, content-rating bug, live badge, skip button, QoS HUD & BIF preview.**

![Version](https://img.shields.io/badge/version-0.1.9-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Video player shells routinely tangle MSE/DRM setup, subtitle parsing, BIF thumbnail scrubbing, intro skipping, live-edge badges, and network stream gateways into a single unmaintainable monolith. `@openwebclient/ui-player` decomposes playback UI into six composable `<sbc-*>` Custom Elements backed by explicit `LoadPlayerMediaOptions` and `PlayerViewState` contracts.

- **Package Directory:** `packages/ui-player/`
- **Dependencies:** `@openwebclient/backend-contract`, `@openwebclient/core`, `@openwebclient/media-core`, `@openwebclient/media-shaka`, `@openwebclient/platform`, `@openwebclient/ui-kit`

## Install

```bash
npm install @openwebclient/ui-player
```

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **QoS HUD** = Quality-of-Service Heads-Up Display showing live bitrate, resolution, stalls, and dropped frames · **Remux Gateway** = HTTP(S) proxy (e.g., MediaMTX/FFmpeg) translating non-browser VLC streams (`rtsp://`, `rtmp://`, `srt://`) into browser-playable HLS/DASH · **Auto-Skip Intro** = automatically seeking past `Intro` segments when `autoSkipIntros` is enabled.

### `LoadPlayerMediaOptions` (`SbcVideoPlayer.loadMedia(options)`)

| Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- |
| `streamUrl` | `string` | `undefined` | Stream URL (HTTP(S) direct, `.m3u8`, `.mpd`, YouTube URL, `blob:`, or VLC network URL). Empty/missing returns `null`. |
| `format` | `string` | `'direct'` | Format hint (`'direct'`, `'hls'`, `'dash'`, `'smooth'`); overridden when `resolveNetworkStream()` classifies an adaptive or YouTube URL. |
| `drm` | `DrmConfigInput \| null` | `null` | Forwarded to `createVideoElementDriver` / Shaka DRM server map. |
| `deviceContext` | `Pick<DeviceContext, 'playbackProfile'> \| null` | `null` | Tunes Shaka ABR caps, buffer goals, and MSE gap-recovery tolerance. |
| `eventBus` | `EventBus \| null` | `null` | Emits driver QoS, ABR switch, track change, and Shaka error events. |
| `shakaModule` | `ShakaModuleLike \| null` | `null` | Explicit Shaka module DI override. |
| `subtitlesText` / `subtitlesUrl` | `string \| null` | `null` | Raw WebVTT/SRT/ASS text or remote URL fetched via `fetchTextWithTimeout(..., { timeoutMs: 8000 })`. |
| `assSubtitleUrl` / `fontAttachmentUrls` / `jassubLoader` | `string \| null` / `ReadonlyArray<string>` / async loader | `null` / `[]` / `undefined` | Lazily hydrates WASM `libass` (`createLazyJassubBridge`) with clean DOM subtitle fallback. |
| `skipSegments` | `ReadonlyArray<SkipSegment>` | `[]` | Active intro/recap/outro segments driving `<sbc-skip-button>` and optional auto-skip. |
| `autoSkipIntros` | `boolean` | `false` (element default) | When `true`, automatically seeks past any segment whose `label` contains `'intro'` and emits `sbc-auto-skip`. |
| `bifBuffer` | `Uint8Array \| ArrayBuffer \| ArrayBufferView \| null` | `null` | Parsed via `parseBif()` for live JPEG scrub-bar previews (ObjectURLs revoked on stop/disconnect). |
| `autoplay` | `boolean` | `false` | Passed to driver and YouTube embed resolution. |
| `streamGatewayUrl` | `string \| null` | `null` | Per-call gateway override for non-HTTP VLC streams; falls back to `player.streamGatewayUrl` then stored gateway URL. |

### `DEFAULT_PLAYER_STATE` (`PlayerViewState`)

| Field | Type | Default | Semantics |
| :--- | :--- | :--- | :--- |
| `status` | `string` | `'idle'` | Lifecycle state (`'idle'`, `'playing'`, `'paused'`, `'ad-break'`, `'ended'`, `'error'`). |
| `positionSec` / `durationSec` / `playbackRate` | `number` | `0` / `0` / `1` | Timeline state synchronized with `<video>` and scrubber controls. |
| `playMethod` | `string` | `'DirectStream'` | Displays `'DirectPlay'`, `'DirectStream'`, or `'Transcode'` badge. |
| `audioTrack` / `audioTracks` | `string` / `string[]` | `'en-US'` / `['en-US']` | Active and selectable audio tracks. |
| `subtitleTrack` / `subtitleTracks` | `string` / `string[]` | `'off'` / `['off', 'en-US']` | Setting `subtitleTrack` via `playerState` calls `driver.selectTextTrack()`. |
| `subtitleStyle` | `SubtitleStyleOptions` | `{ fontSize: 'medium', backgroundOpacity: 0.75, edgeStyle: 'drop-shadow' }` | Visual styling applied to caption overlay. |
| `isLive` / `liveEdgeSec` | `boolean` / `number \| null` | `false` / `null` | Enables live badge and `jump-live` command. |

### Custom Element Contracts (`<sbc-*>`)

| Tag | Key Properties / Attributes | Dispatched CustomEvents | Default / Notes |
| :--- | :--- | :--- | :--- |
| `<sbc-video-player>` | Props: `playerState`, `activeCaption`, `qosMetrics`, `assBridge`, `streamGatewayUrl`, `autoSkipIntros`; Methods: `loadMedia()`, `stop()`, `getVideoElement()`, `ensureDom()`, `updateTimeline()`, `updateCaption()` | `sbc-player-action`, `sbc-player-open-url`, `sbc-player-timeupdate`, `sbc-player-ended`, `sbc-auto-skip`, `sbc-live-ended` | Hotkeys on stage (ignored inside `INPUT`/`TEXTAREA`): `Space`/`k` play/pause, `m` mute, `f` fullscreen. |
| `<sbc-source-launcher>` | Props: `deviceContext`, `eventBus`; Methods: `getPlayerElement()`, `stop()`, `clearQueue()`, `addLocalFiles()`, `playQueueIndex()` | `sbc-source-loaded` | Includes `SAMPLE_SOURCE_PRESETS`, local file/subtitle queue, and persistent remux gateway URL input. |
| `<sbc-content-rating-bug>` | Attrs: `rating`, `advisory`, `visible` | — | Displays age/maturity rating and content advisory descriptors. |
| `<sbc-live-badge>` | Attrs: `live`, `behind-sec` | `sbc-jump-live` (`{ behindSec }`) | `live` defaults `!== 'false'`; shows `-Ns BEHIND LIVE` + `Jump to Live` button when `behind-sec > 5`. |
| `<sbc-skip-button>` | Attrs: `label`, `segment-type`, `visible` | `sbc-skip-segment` (`{ segmentType, label }`) | `segment-type: 'intro'`, `label: 'Skip <segmentType>'`, `visible !== 'false'`. |
| `<sbc-qos-hud>` | Prop: `metrics` (`QosHudMetrics \| null`) | — | Renders live bitrate, resolution, stalls, gap jumps, and play method. |

### Resolution Precedence & Failure Modes

- **Remux Gateway Precedence (`loadPlayerMedia`):** `options.streamGatewayUrl` > `player.streamGatewayUrl` property > persisted browser gateway URL (`readStoredGatewayUrl()`) > `null`.
- **Unsafe or Unproxied Network URLs:** `resolveNetworkStream()` errors (empty URL, `javascript:`/`data:`/`file:`, unsupported scheme) or unproxied `rtsp://`/`rtmp://` URLs (`requiresGateway: true`) surface a descriptive banner message in `_errorMessage` without throwing unhandled rejections.
- **Ad-Break Scrub Guard:** Scrubber input is ignored whenever `playerState.status === 'ad-break'`.
- **Decode Errors & Cleanup:** Native `<video>` error events populate `_errorMessage` (`video.error.message` or `Media decode error (code <n>)`); replacing `assBridge` or disconnecting `<sbc-video-player>` destroys the previous WASM `libass` bridge, unbinds video/track listeners, revokes BIF ObjectURLs, and tears down the `<video>` element via `BaseElement`.

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/ui-player`.

- **Underlying Media & Sibling UI:** [← `@openwebclient/media-shaka`](../media-shaka/README.md) · [`@openwebclient/ui-catalog` →](../ui-catalog/README.md) · [`@openwebclient/ui-ecosystem` →](../ui-ecosystem/README.md)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Architecture Overview →](../../docs/architecture.md) · [Visual Demo →](../../DEMO.md)
