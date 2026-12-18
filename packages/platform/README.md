<div align="center">

# @openwebclient/platform

**14-target DeviceContext, LRUD/Gamepad input, spatial nav, OEM hooks/TTS, Tizen/webOS/Console IAP billing & automation.**

![Version](https://img.shields.io/badge/version-0.1.6-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Scattering `navigator.userAgent` checks, TV remote `keyCode` tables, and vendor store SDK calls across UI components creates brittle, untestable clients. `@openwebclient/platform` isolates all 14 browser, Smart TV, and game-console targets behind one declarative `DeviceContext` contract and dependency-injected input, billing, TTS, and automation bridges.

- **Package Directory:** `packages/platform/`
- **Dependencies:** `@openwebclient/core`, `@build-once-spa/runtime-base-path`

## Install

```bash
npm install @openwebclient/platform
```

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **`DeviceContext`** = frozen capability snapshot describing screen, input, overscan, and codec limits so components stay platform-agnostic · **LRUD** = Left/Right/Up/Down 10-foot Smart TV remote navigation · **IAP** = In-App Purchase store checkout (Tizen Checkout, webOS Store, PlayStation/Xbox Store, or Web QR fallback).

### `CreateDeviceContextOptions` (`createDeviceContext`)

| Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- |
| `targetId` | `string` | Auto-detected via `detectTargetPlatform()` | One of 14 `DeployedDevice` keys: `'desktop-web'`, `'mobile-web'`, `'tizen'`, `'webos'`, `'vidaa'`, `'vizio'`, `'sky'`, `'titanos'`, `'firebolt'`, `'vewd'`, `'fetchtv'`, `'claro'`, `'playstation'`, `'xbox'`. Unknown IDs fall back to `'desktop-web'`. |
| `overrides` | `Partial<DeviceContext> & { videoCapabilityProfile?: Partial<VideoCapabilityProfile>; playbackProfile?: Partial<VideoCapabilityProfile> }` | `{}` | Shallow-merged over the resolved target profile; `playbackProfile` overrides `videoCapabilityProfile` and both aliases are kept synchronized. |
| `runtimeGlobal` | `RuntimeGlobalLike \| null` | `undefined` | Optional injected global host for OEM runtime detection (e.g., `tizen`, `webOS`, `Firebolt`) and `isPackagedAppRuntime()`. |
| `lifecycle` | `Partial<DeviceLifecycleHooks>` | `{}` | Overrides `exitApp`, `keepScreenAwake`, and `isOnline` callbacks on both top-level properties and frozen `lifecycle`. |
| `userAgent` | `string` | `''` | Used by `detectTargetPlatform()` when `targetId` is omitted. |
| `maxTouchPoints` | `number` | `0` | Touch-point hint used when distinguishing `'mobile-web'` from `'desktop-web'`. |

### Input Manager & Multi-Gamepad Poller (`CreateInputManagerOptions`, `GamepadPollerOptions`)

| Interface | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `CreateInputManagerOptions` | `eventBus` | `EventBus \| null` | `null` | Emits `input:mode-change`, `focus:change`, and `input:action`. |
| `CreateInputManagerOptions` | `deviceContext` | `Pick<DeviceContext, 'clientClass'> \| null` | `null` | Derives initial mode when `initialMode` is omitted (`'console'` → `'gamepad'`, `'smart-tv'` → `'spatial'`, else `'pointer'`). |
| `CreateInputManagerOptions` | `initialMode` | `string \| null` | `null` | Explicit starting input mode (`'pointer'`, `'spatial'`, `'gamepad'`). |
| `GamepadPollerOptions` (`gamepad`) | `deadzone` | `number` | `0.65` (`DEFAULT_GAMEPAD_DEADZONE`) | Analog stick threshold (`>= 0`, finite); values below threshold are ignored per `gamepad.index`. |
| `GamepadPollerOptions` (`gamepad`) | `repeatDelayMs` | `number` | `350` (`DEFAULT_GAMEPAD_REPEAT_DELAY_MS`) | Initial hold delay (`>= 0`) before held analog stick starts repeating directional actions. |
| `GamepadPollerOptions` (`gamepad`) | `repeatIntervalMs` | `number` | `150` (`DEFAULT_GAMEPAD_REPEAT_INTERVAL_MS`) | Repeat cadence (`>= 1`) while stick remains past `deadzone`. |

### OEM Billing, TTS, Remote Flags & Automation Bridge

| Factory / Interface | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `CreateIapBillingAdapterOptions` | `targetId` | `string` | **Required** | Maps via `resolveBillingProvider()`: `tizen` → `'tizen-checkout'`, `webos` → `'webos-store'`, `playstation` → `'playstation-store'`, `xbox` → `'xbox-store'`, all others → `'web-qr'`. |
| `CreateIapBillingAdapterOptions` | `skuPrefix` | `string` | `'openclient.plan'` | Generates store SKUs as `${skuPrefix}.${provider}.${planId}`. |
| `CreateIapBillingAdapterOptions` | `currency` | `string` | `'USD'` | Fallback ISO-4217 currency when `oemBridge.getProducts()` omits `currency`. |
| `CreateIapBillingAdapterOptions` | `oemBridge` | `OemStoreBridge \| null` | `null` | Native OEM checkout driver (`createTizenBillingDriver`, `createWebOsBillingDriver`, `createConsoleStoreDriver`). |
| `CreateIapBillingAdapterOptions` | `now` | `() => number` | `() => Date.now()` | Clock hook for deterministic transaction IDs in tests. |
| `createTtsEngine(options)` | `enabled` | `boolean` | `true` | Passing `false` suppresses `speak()` calls until `setEnabled(true)`. |
| `createTtsEngine(options)` | `locale` / `rate` | `string` / `number` | `'en-US'` / `1.0` | Default speech locale and playback rate; overridable per `speak()` call. |
| `createTtsEngine(options)` | `oemSpeak` / `oemCancel` | Functions \| `null` | `null` | OEM screen-reader bridge (Tizen/webOS/Firebolt); takes precedence over Web `speechSynthesis`. |
| `createTtsEngine(options)` | `speechSynthesis` | `SpeechSynthesisLike \| null` | `window.speechSynthesis ?? null` | Browser TTS fallback; falls back to `'noop'` backend if absent. |
| `createTtsEngine(options)` | `eventBus` | `EventBus \| null` | `null` | Emits `tts:speak` with `{ text, locale, backend }`. |
| `createRemoteFeatureFlagSync(options)` | `featureFlags` / `fetcher` | Required DI handles | **Required** | Writes remote flag maps into `FeatureFlags.setOverride()` and tracks conditional `etag`. |
| `createRemoteFeatureFlagSync(options)` | `ttlMs` | `number` | `60_000` | Cache TTL in ms; `sync({ force: true })` bypasses TTL. |
| `createRemoteFeatureFlagSync(options)` | `eventBus` / `now` | `EventBus \| null` / `() => number` | `null` / `Date.now` | Emits `flags:remote-synced` or `flags:remote-sync-error`. |
| `installAutomationBridge(options)` | `target` | `AutomationBridgeTarget` | **Required** | Exposes version `'1.0'` diagnostics & remote-key API on `runtimeGlobal.__OPENCLIENT_AUTOMATION__`. |
| `installAutomationBridge(options)` | `enabled` / `runtimeGlobal` | `boolean` / `Record<string, unknown> \| null` | `true` / `globalThis` | When `enabled` is `false` or host is `null`, returns `{ api: null, uninstall }`. |
| `registerTizenMediaKeys(options)` | `tvInputDevice` / `keys` | `TizenTvInputDeviceLike \| null` / `readonly string[]` | `globalThis.tizen.tvinputdevice` / `DEFAULT_TIZEN_MEDIA_KEYS` | Registers Tizen remote playback keys (`MediaPlay`, `MediaPause`, `MediaPlayPause`, `MediaStop`, `MediaRewind`, `MediaFastForward`) via `registerKeyBatch` (or per-key `registerKey` fallback); returns idempotent `unregister()`. |
| `createAppLifecycleGuard(options)` | `documentTarget` / `windowTarget` / `eventBus` | `LifecycleDocumentLike` / `LifecycleWindowLike` / `EventBus \| null` | Global `document`/`window` / `null` | Deduplicates `visibilitychange`, `webkitvisibilitychange`, `pagehide`, and `window.focus` into `platform:suspend` / `platform:resume` + `onSuspend` / `onResume` callbacks. |
| `createScreenWakeLockController(options)` | `wakeLockApi` / `tizenAppCommon` / `documentTarget` | `NavigatorWakeLockLike` / `TizenAppCommonLike` / `WakeLockDocumentLike` | `navigator.wakeLock` / `null` / `document` | Acquires W3C Screen Wake Lock or Samsung Tizen `webapis.appcommon.setScreenSaver(0)` during active playback, auto-reacquires on `visibilitychange` visible, and releases cleanly on `destroy()`. |
| `createSpatialDomNavigator(options)` | `scrollBehavior` | `'auto' \| 'smooth'` | `'auto'` | Uses `'auto'` by default on TV profiles to prevent Chromium 53–68 mid-scroll rect drift; wraps `scrollIntoView` in `try/catch` with `scrollIntoView(false)` fallback and exposes `recoverFocus()` for post-OS-overlay recovery. |

### Resolution Precedence & Failure Modes

- **Target Detection Precedence (`createDeviceContext`):** Explicit `targetId` > `detectTargetPlatform({ deployedDeviceKey, userAgent, maxTouchPoints, runtimeGlobal })` > `'desktop-web'` safe fallback.
- **Playback Profile Merge Precedence:** `overrides.playbackProfile` > `overrides.videoCapabilityProfile` > target's base `playbackProfile`.
- **Spatial DOM Navigation (`spatialDomNavigator`):** Skips `hidden`, `inert`, `aria-hidden="true"`, `display: none`, and `visibility: hidden` subtrees; pierces open `shadowRoot` boundaries; applies a `2.75x` orthogonal penalty (`DOM_ORTHOGONAL_PENALTY`) to keep D-pad focus aligned within rows/columns.
- **Input Key Guard (`RFC-003 §2.8`):** `handleKeyEvent()` ignores `event.isComposing` (CJK IME) and ignores navigation/editing keys inside `INPUT`, `TEXTAREA`, `SELECT`, or `contentEditable` elements (except `Escape` / Tizen `10009` / webOS `461` to exit input cleanly); maps legacy TV keyCodes (`10009` Tizen Back, `10182` Tizen Exit, `461` webOS Back, `10252` Tizen Play/Pause, `415`/`19`/`413`/`412`/`417` media keys).
- **TTS Backend Precedence:** `'oem-bridge'` (`oemSpeak` provided) > `'speech-synthesis'` (`speechSynthesis` available) > `'noop'` (`speak()` returns `false`).
- **IAP Failure Codes (`PurchaseReceipt.errorCode`):**
  - `OEM_STORE_UNAVAILABLE` — Native checkout target (`tizen`, `webos`, `playstation`, `xbox`) invoked without an `oemBridge.purchase` implementation.
  - `PURCHASE_CANCELLED` — User cancelled the native OEM checkout sheet (`cancelled: true`).
- **Remote Flag Sync Fallback:** Network/fetcher exceptions emit `flags:remote-sync-error` and return `{ updated: false, source: 'fallback', flags }` preserving previously cached flags without throwing.

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/platform`.

- **Previous / Next Layers:** [← `@openwebclient/core`](../core/README.md) · [`@openwebclient/backend-contract` →](../backend-contract/README.md) · [`@openwebclient/ui-kit` →](../ui-kit/README.md)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Device Installation Guide →](../../docs/device-installation-guide.md) · [Visual Demo →](../../DEMO.md)
