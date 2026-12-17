<div align="center">

# @openwebclient/backend-contract

**Zero-dependency MediaBackendContract, HTTP retry/errors/sanitizer, ServerRegistry & InMemory test adapter.**

![Version](https://img.shields.io/badge/version-0.1.8-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Coupling UI controllers directly to a specific backend's REST routes, retry timers, or token-refresh races prevents switching between Jellyfin, commercial OTT APIs, and offline test doubles. `@openwebclient/backend-contract` defines the canonical 10-domain `MediaBackendContract`, resilient JSON HTTP transport, structured `HttpApiError`, multi-server registry, and deterministic in-memory adapter.

- **Package Directory:** `packages/backend-contract/`
- **Dependencies:** `@openwebclient/core`

## Install

```bash
npm install @openwebclient/backend-contract
```

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **Single-Flight `401` Refresh** = deduplicating concurrent expired-token requests so only one token refresh call fires while others await its result · **Full-Jitter Backoff** = randomizing retry delays between `0` and the exponential cap to prevent thundering herds · **DI (Dependency Injection)** = passing `fetchImpl` or storage handles as options so code runs identically in browsers and offline Node tests.

### `CreateJsonHttpClientOptions` (`createJsonHttpClient`) & `BackoffOptions` (`computeBackoffDelayMs`)

| Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- |
| `origin` | `string` | `''` | Base origin URL; trailing slashes are stripped before appending `pathname`. |
| `fetchImpl` | `FetchLike \| null` | `undefined` | Injected Fetch implementation; missing/non-function throws `HttpApiError` with code `${errorPrefix}_NO_FETCH`. |
| `errorPrefix` | `string` | `'HTTP'` | Domain tag prefixed onto error codes (`${errorPrefix}_HTTP_<status>`, `${errorPrefix}_NETWORK_ERROR`, `${errorPrefix}_ABORTED`, `${errorPrefix}_NO_FETCH`). |
| `getHeaders` | `(opts: { auth: boolean }) => Record<string, string>` | `() => ({})` | Dynamic header factory invoked per attempt (e.g., Bearer or `MediaBrowser` auth headers). |
| `onUnauthorized` | `(() => Promise<boolean>) \| null` | `null` | Single-flight `401` refresh hook invoked once per request when `auth !== false`; returning `true` replays the request. |
| `timeoutMs` | `number` | `15000` | Per-attempt `AbortController` timeout in ms; overridable per call via `HttpRequestOptions.timeoutMs`. `<= 0` disables timeout. |
| `maxRetries` | `number` | `2` | Maximum retry attempts after the initial try (`total attempts = maxRetries + 1`) on retryable statuses or network errors. |
| `baseDelayMs` | `number` | `200` | Exponential backoff base in ms (`cap = min(maxDelayMs, baseDelayMs * 2^attempt)`). |
| `maxDelayMs` | `number` | `4000` | Hard ceiling in ms for both exponential backoff and parsed `Retry-After` delays. |
| `sleepImpl` | `(ms: number) => Promise<void>` | `defaultSleep` | Injectable async sleep for fast deterministic retry unit tests. |
| `rng` | `() => number` | `Math.random` | Random factor (`0..1`) applied to `cap` for full-jitter backoff. |

### `FetchTextOptions` (`fetchTextWithTimeout`), `ServerRegistry` & `CreateInMemoryBackendOptions`

| Factory / Interface | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `FetchTextOptions` | `timeoutMs` | `number` | `8000` | Per-request timeout in ms for UTF-8 manifests/subtitles; returns `null` on timeout, abort, or non-`2xx`. |
| `FetchTextOptions` | `signal` / `fetchImpl` | `AbortSignal` / DI fetch | `undefined` / global `fetch` | Supports external cancellation alongside internal timeout timer. |
| `createServerRegistry(options)` | `storage` | `PersistedStorage \| null` | `null` | Persists saved server profiles under key `'backend:server-registry'`. |
| `createServerRegistry(options)` | `fetchImpl` | `FetchLike \| null` | global `fetch` or `null` | Used by `pingServer(url)` to probe `GET ${url}/System/Info/Public`. |
| `createServerRegistry(options)` | `initialServers` | `ReadonlyArray<SavedServerProfile>` | `[]` | Fallback seed list used only when `storage` has no saved server array. |
| `CreateInMemoryBackendOptions` | `flavor` | `'jellyfin' \| 'streaming-ott' \| string` | `'jellyfin'` | Selects simulated capability flags, session user (`jf-admin-1` vs. `ott-acct-1`), and adapter `id`. |
| `CreateInMemoryBackendOptions` | `items` / `channels` / `epg` | Seed arrays | `DEFAULT_SEED_ITEMS` / `DEFAULT_LIVE_CHANNELS` / `DEFAULT_EPG` | Normalized via `normalizeMediaItem()` (converts 100ns `RunTimeTicks` to seconds). |

### `MediaBackendContract` Validation & Capabilities (`assertMediaBackendContract`, `createCapabilityMap`)

- **Required Domains (`REQUIRED_BACKEND_DOMAINS`):** Every adapter MUST expose an `id` (string), `capabilities` object, and all 10 domain objects: `auth`, `profiles`, `catalog`, `userData`, `playback`, `liveTv`, `syncPlay`, `sessions`, `downloads`, `admin`. Missing fields throw a descriptive `Error`.
- **Baseline Capabilities (`DEFAULT_BACKEND_CAPABILITIES`):** All 20 boolean flags default to `false` except `emailPasswordAuth: true`; adapters opt in via `createCapabilityMap(overrides)`.

### Resolution Precedence & Failure Modes

- **Timeout Precedence:** Per-request `HttpRequestOptions.timeoutMs` > client-level `CreateJsonHttpClientOptions.timeoutMs` (`15000`).
- **Retry Delay Precedence (`computeBackoffDelayMs`):** HTTP `Retry-After` header (seconds or HTTP-date, clamped to `<= maxDelayMs`) > full-jitter exponential backoff (`round(min(maxDelayMs, baseDelayMs * 2^attempt) * rng())`).
- **Retryable HTTP Statuses (`RETRYABLE_HTTP_STATUSES`):** `408`, `429`, `500`, `502`, `503`, `504`, plus transient transport errors (never retries `AbortError` or non-retryable `4xx`).
- **Structured `HttpApiError` Contract:** Preserves `status`, `code`, `domain`, `retryable`, and explicit `this.cause` (ES2017 Smart TV safe).
- **Terminal vs. Transient Auth Classification (`isTerminalAuthFailure`):** Returns `true` only for `400 <= status < 500` excluding `408` (Request Timeout) and `429` (Too Many Requests), ensuring transient `5xx`/`429`/network blips never wipe active sessions.

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/backend-contract`.

- **Concrete Adapters:** [`@openwebclient/backend-jellyfin` →](../backend-jellyfin/README.md) · [`@openwebclient/backend-ott` →](../backend-ott/README.md)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Architecture Overview →](../../docs/architecture.md) · [Visual Demo →](../../DEMO.md)
