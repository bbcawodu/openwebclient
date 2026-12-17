<div align="center">

# @openwebclient/backend-ott

**Opt-in Streaming OTT / SVOD backend DI adapter with 401 single-flight refresh, catalog & profile APIs.**

![Version](https://img.shields.io/badge/version-0.1.6-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Commercial SVOD / OTT streaming backends require OAuth2 Bearer headers, active-profile scoping (`x-profile-id`), device-target headers, concurrent-stream leases, and race-free `401` token refresh without nuking sessions during transient `5xx` outages. `@openwebclient/backend-ott` implements all of these behind `MediaBackendContract`.

- **Package Directory:** `packages/backend-ott/`
- **Dependencies:** `@openwebclient/backend-contract`, `@openwebclient/platform`

## Install

```bash
npm install @openwebclient/backend-ott
```

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **SVOD / OTT** = Subscription Video On Demand / Over-The-Top streaming service · **Terminal Auth Failure** = non-transient `4xx` error (excluding `408` timeout and `429` rate limit) indicating an expired or revoked refresh token.

### `CreateStreamingOttBackendOptions` (`createStreamingOttBackendAdapter`)

| Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- |
| `baseUrl` | `string` | `'https://api.ott.example.com'` | API origin URL; trailing slashes are stripped. |
| `clientId` | `string` | `'openclient-web'` | Sent on every request as `x-client-id`. |
| `fetchImpl` | `FetchLike \| null` | Global `fetch` (if defined) else `null` | Passed to `createJsonHttpClient({ errorPrefix: 'OTT' })`; `null` fails with `OTT_NO_FETCH`. |
| `deviceContext` | `Pick<DeviceContext, 'targetId' \| 'playbackProfile'> \| null` | `null` | Sets `x-device-target` header (default `'desktop-web'`) and informs playback/DRM requests. |
| `onSessionExpired` | `(() => void) \| null` | `null` | Invoked only when `refreshSession()` fails with a **terminal** `4xx` auth error (clearing tokens, profile, and user state). |

### Request Headers & Capability Map

- **Automatically Attached Headers:**
  - `x-client-id`: `clientId`
  - `x-device-target`: `deviceContext?.targetId ?? 'desktop-web'`
  - `authorization`: `Bearer <accessToken>` (when `auth: true` and signed in)
  - `x-profile-id`: active profile ID (when a profile is selected)
- **Enabled Capabilities:** `emailPasswordAuth`, `devicePinAuth`, `qrPairing`, `multiProfile`, `liveTvEpg`, `offlineDownloads`, `collections`, `playlists`, `concurrentStreamLease`, `adBreaks`, `markPlayed`, `reviewsAndRatings`.
- **Disabled Capabilities:** `quickConnect`, `multiLibrary`, `directPlayTranscode`, `dvrTimers`, `syncPlay`, `remoteCast`, `audioQueue`, `serverAdmin`.

### Resolution Precedence & Failure Modes

- **Single-Flight `401` Recovery Flow:**
  1. When an authenticated request receives HTTP `401` and a `refreshToken` exists, `createJsonHttpClient` runs `auth.refreshSession()` once across all concurrent callers.
  2. If refresh yields a new `accessToken`, queued requests replay automatically with the updated Bearer header.
  3. If refresh throws and `isTerminalAuthFailure(err)` is `true` (`4xx` except `408`/`429`), the adapter clears `accessToken`, `refreshToken`, `activeProfileId`, and `currentUser`, then invokes `onSessionExpired?.()`.
  4. If refresh fails due to a transient `5xx`, `408`, `429`, or network error, tokens are **preserved** and `onSessionExpired` is **not** called so the user survives short backend blips.
- **HTTP Errors:** All transport/status errors surface as `HttpApiError` with `domain: 'OTT'` and codes `OTT_HTTP_<status>`, `OTT_NETWORK_ERROR`, `OTT_ABORTED`, or `OTT_NO_FETCH` (`15000ms` default timeout, `2` retries with full-jitter backoff).

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/backend-ott`.

- **Related Packages:** [← `@openwebclient/backend-contract`](../backend-contract/README.md) · [`@openwebclient/backend-jellyfin` →](../backend-jellyfin/README.md) · [`@openwebclient/media-core` →](../media-core/README.md)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Architecture Overview →](../../docs/architecture.md) · [Visual Demo →](../../DEMO.md)
