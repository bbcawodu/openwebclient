<div align="center">

# @openwebclient/backend-jellyfin

**Opt-in Jellyfin REST + WebSocket /socket backend DI adapter with QuickConnect, Live TV, SyncPlay & admin endpoints.**

![Version](https://img.shields.io/badge/version-0.1.6-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Integrating directly with a Jellyfin Media Server requires `MediaBrowser` authorization header formatting, `DeviceProfile` capability negotiation, DirectPlay vs. Transcode diagnostics, `/MediaSegments` normalization, and a keep-alive `/socket` WebSocket client. `@openwebclient/backend-jellyfin` encapsulates all of this behind the standard `MediaBackendContract`.

- **Package Directory:** `packages/backend-jellyfin/`
- **Dependencies:** `@openwebclient/backend-contract`, `@openwebclient/core`, `@openwebclient/platform`

## Install

```bash
npm install @openwebclient/backend-jellyfin
```

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **`MediaBrowser` Header** = Jellyfin's structured `Authorization` header carrying client/device metadata and optional access token · **DirectPlay vs. Transcode** = whether the client decodes the source file natively or asks the Jellyfin server to re-encode it to HLS · **`ForceKeepAlive`** = server WebSocket frame telling the client how often to reply with `KeepAlive`.

### `CreateJellyfinBackendOptions` (`createJellyfinBackendAdapter`)

| Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- |
| `serverUrl` | `string` | `'http://localhost:8096'` | Jellyfin server origin; trailing slashes are stripped. |
| `clientName` | `string` | `'OpenClient Media'` | Sent as `Client="..."` in `MediaBrowser` `Authorization` header (double quotes sanitized). |
| `deviceName` | `string` | `'Browser Client'` | Fallback `Device="..."` header and `DeviceProfile.Name` when `deviceContext.label` is absent. |
| `deviceId` | `string` | `'openclient-device-1'` | Sent as `DeviceId="..."` in `MediaBrowser` header and `/socket` query params. |
| `version` | `string` | `'0.1.0'` | Sent as `Version="..."` in `MediaBrowser` header. |
| `fetchImpl` | `FetchLike \| null` | Global `fetch` (if defined) else `null` | Passed to `createJsonHttpClient({ errorPrefix: 'JELLYFIN' })`; `null` fails requests with `JELLYFIN_NO_FETCH`. |
| `deviceContext` | `Pick<DeviceContext, 'label' \| 'playbackProfile'> \| null` | `null` | Drives `MaxStreamingBitrate` (`(maxBitrateKbps \|\| 12000) * 1000`) in `buildJellyfinDeviceProfile()` and `Device="..."` header. |

### `createJellyfinSocketClient(options)` (`/socket` WebSocket Client)

| Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- |
| `serverUrl` | `string` | **Required** | Converted via `buildJellyfinSocketUrl()` (`https:` → `wss:`, `http:` → `ws:`) with `/socket?api_key=...&deviceId=...`. |
| `accessToken` | `string` | **Required** | Appended as `api_key` query parameter on socket handshake. |
| `deviceId` | `string` | `'openclient-device-1'` | Appended as `deviceId` query parameter on socket handshake. |
| `eventBus` | `EventBus \| null` | `null` | Routes incoming `Playstate`, `GeneralCommand`, `SyncPlay*`, `LibraryChanged`, and `Sessions` frames onto the bus. |
| `webSocketFactory` | `(url: string) => WebSocketLike` | Native `new WebSocket(url)` wrapper | DI seam for unit tests or custom WebSocket transports. |
| `reconnectBaseMs` | `number` | `1000` | Base delay in ms for exponential reconnect backoff after unintentional disconnects. |
| `maxReconnectAttempts` | `number` | `5` | Maximum automatic reconnect attempts before stopping (`disconnect()` marks close as intentional and clears timers). |

### Exported Capability Profile & Diagnostics Helpers

- **`JELLYFIN_CAPABILITIES`:** Enables `emailPasswordAuth`, `qrPairing`, `quickConnect`, `multiLibrary`, `directPlayTranscode`, `liveTvEpg`, `dvrTimers`, `syncPlay`, `remoteCast`, `offlineDownloads`, `audioQueue`, `collections`, `playlists`, `markPlayed`, `serverAdmin`; disables `devicePinAuth`, `multiProfile`, `concurrentStreamLease`, `adBreaks`, `reviewsAndRatings`.
- **`buildJellyfinDeviceProfile`:** Advertises DirectPlay containers `mp4,m4v,webm` (`h264,vp9,av1` + `aac,mp3,opus`), audio `mp3,flac,ogg,aac`, HLS `ts` (`h264`/`aac`) transcode fallback, and external `vtt`/`ass`/`srt` subtitles.
- **`extractDirectPlayDiagnostics` / `extractJellyfinSubtitleAssets` / `fetchJellyfinSkipSegments`:** Resolves `playMethod` (`'DirectPlay' | 'DirectStream' | 'Transcode'`), `transcodeReasons`, ASS subtitle + font attachment URLs, and Jellyfin 10.10+ `/MediaSegments` skip cues.

### Resolution Precedence & Failure Modes

- **Device Identity Precedence:** `deviceContext.label` > `deviceName` (`'Browser Client'`).
- **Keep-Alive Cadence:** On incoming `ForceKeepAlive` (`Data` in seconds, default `30`), client sends `KeepAlive` immediately and every `max(5, floor(Data / 2))` seconds (timer `.unref()`'d in Node).
- **HTTP Errors:** All REST failures surface as `HttpApiError` with `domain: 'JELLYFIN'` and codes `JELLYFIN_HTTP_<status>`, `JELLYFIN_NETWORK_ERROR`, `JELLYFIN_ABORTED`, or `JELLYFIN_NO_FETCH` (inheriting `createJsonHttpClient` retry & timeout defaults: `15000ms` timeout, `2` retries).
- **Malformed Socket Frames:** Non-string or invalid JSON frames on `/socket` are safely ignored without crashing the connection; `sendMessage()` returns `false` when disconnected.

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/backend-jellyfin`.

- **Related Packages:** [← `@openwebclient/backend-contract`](../backend-contract/README.md) · [`@openwebclient/backend-ott` →](../backend-ott/README.md) · [`@openwebclient/ui-ecosystem` →](../ui-ecosystem/README.md)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Architecture Overview →](../../docs/architecture.md) · [Visual Demo →](../../DEMO.md)
