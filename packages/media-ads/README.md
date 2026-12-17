<div align="center">

# @openwebclient/media-ads

**Opt-in VAST/VMAP/IMA/OMID/TrueX/SSAI/PAL client & server-side ad-insertion modules.**

![Version](https://img.shields.io/badge/version-0.1.6-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Ad monetization mixes vendor browser SDKs (Google IMA, OMID, PAL, TrueX) with clean-room XML parsers (VAST/VMAP) and server-stitched timeline math (SSAI), often breaking Smart TV builds where third-party ad scripts are blocked or absent. `@openwebclient/media-ads` wraps every vendor SDK behind a dependency-injected adapter with deterministic clean-room fallbacks.

- **Package Directory:** `packages/media-ads/`
- **Dependencies:** `@openwebclient/core`, `@openwebclient/media-core`

## Install

```bash
npm install @openwebclient/media-ads
```

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **VAST / VMAP** = IAB XML standards describing individual linear video ads (`VAST`) and multi-break pre/mid/post-roll schedules (`VMAP`) · **SSAI** = Server-Side Ad Insertion where ads are stitched into a single media stream · **OMID** = IAB Open Measurement viewability SDK · **PAL** = Google Programmatic Access Library generating anti-fraud ad nonces.

### Ad SDK & Nonce Adapter Options

| Factory / Interface | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `createImaSdkAdapter(options)` | `adsLoader` | `ImaAdsLoaderLike \| null` | `null` | When provided, `mode === 'google-ima'`; when omitted/`null`, `mode === 'clean-room-fallback'`. `requestAdTag()` defaults slot size to `1280x720`. |
| `createOmidViewabilityAdapter(options)` | `client` | `OmidSessionClientLike \| null` | `null` | Optional injected OMID session client; records lifecycle events in memory even when `client` is `null`. |
| `createOmidViewabilityAdapter(options)` | `partnerName` / `partnerVersion` | `string` / `string` | `'OpenClient'` / `'1.0.0'` | Forwarded to `client.startSession()` on `start()`. |
| `createTruexAdAdapter(options)` | `client` | `TruexClientLike \| null` | `null` | Exposes `available: Boolean(client)`; when `null`, `offerInteractiveOptIn()` resolves `{ optedIn: false, skipLinearPod: false }`. |
| `CreatePalNonceAdapterOptions` | `palSdk` | `PalSdkLike \| null` | `null` | Explicit PAL SDK; otherwise probes `globalThis.google?.ima?.pal`. |
| `CreatePalNonceAdapterOptions` | `eventBus` | `EventBus \| null` | `null` | Emits `ads:pal-nonce` with `{ nonce, sdkBacked }`. |
| `CreatePalNonceAdapterOptions` | `playerType` / `playerVersion` | `string` / `string` | `'OpenClientShaka'` / `'0.1.0'` | Populated onto `PalSdkLike.NonceRequest`. |
| `PalRequestParams` (`generateNonce`) | `descriptionUrl` | `string` | **Required** | Content description URL submitted to PAL `NonceRequest`. |
| `PalRequestParams` (`generateNonce`) | `allowStorage` | `boolean` | `true` (`!== false`) | Controls `ConsentSettings.allowStorage` for privacy-gated ad requests. |
| `PalRequestParams` (`generateNonce`) | `adWillAutoPlay` / `adWillPlayMuted` / `continuousPlayback` | `boolean` | `false` | Boolean playback signals coerced via `Boolean(...)`. |
| `PalRequestParams` (`generateNonce`) | `videoWidth` / `videoHeight` | `number` | `undefined` | Included on `NonceRequest` only when truthy. |

### SSAI Timeline & XML Parser Contracts (`createSsaiTimeline`, `parseVastXml`, `parseVmapXml`)

| Function / Type | Input / Field | Type | Default / Normalization | Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `createSsaiTimeline(initialRanges)` | `initialRanges` | `ReadonlyArray<SsaiAdRange>` | `[]` | Filters out invalid ranges (`!Number.isFinite` or `endSec <= startSec`), coerces `watched` to `boolean`, and sorts ascending by `startSec`. |
| `parseVastXml(xml)` | `xml` | `string` | `version: '4.0'`, `durationSec: 15`, `type: 'video/mp4'` | Unwraps `<![CDATA[...]]>`, parses `HH:MM:SS` and `%` `skipoffset` via `parseVastTimecodeSec()`, and skips `<Ad>` blocks lacking `<Linear>`. |
| `parseVmapXml(xml)` | `xml` | `string` | `version: '1.0'`, `breakType: 'linear'`, `timeOffset: 'start'` | Resolves `start`/`00:00:00`/`0%` → `'pre-roll'`, `end`/`100%` → `'post-roll'`, positive offsets → `'mid-roll'`, and sorts breaks from pre-roll through post-roll. |

### Resolution Precedence & Failure Modes

- **PAL SDK Resolution Precedence:** Injected `palSdk` option > `globalThis.google?.ima?.pal` > deterministic fallback nonce `` `pal-fallback-${Date.now().toString(36)}` `` (`sdkBacked: false`) so ad playback never blocks when Google PAL is blocked by ad blockers or absent on Smart TVs.
- **SSAI Seek-Lock Rules (`clampSeekOutsideAdBreak`):**
  1. Seeking while currently inside an **unwatched** ad pod snaps back to `fromStreamSec` (`blockedByAd: currentAd`).
  2. Seeking forward past one or more unwatched mid-roll pods snaps to the first skipped pod's `startSec`.
  3. Landing directly inside an unwatched pod snaps to that pod's `startSec`.
  4. Once `markRangeWatched(rangeId)` is called, scrubbing across that range is unrestricted (`blockedByAd: null`).
- **Empty / Guarded Inputs:** `createImaSdkAdapter.requestAdTag('')` returns `{ requested: false, mode }`; `createOmidViewabilityAdapter` ignores `impression()`, `quartile()`, and `finish()` calls while `active === false`.

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/media-ads`.

- **Related Packages:** [← `@openwebclient/media-shaka`](../media-shaka/README.md) · [`@openwebclient/media-core` →](../media-core/README.md) · [`@openwebclient/core` (Consent Manager) →](../core/README.md)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Architecture Overview →](../../docs/architecture.md) · [Visual Demo →](../../DEMO.md)
