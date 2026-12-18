<div align="center">

# @openwebclient/ui-catalog

**Catalog discovery rails, virtualized recycler, account/auth/server pickers & compliance/paywall flows.**

![Version](https://img.shields.io/badge/version-0.1.11-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Streaming apps need 10,000+ item virtualized rails that stay smooth on low-RAM Smart TVs, plus complete discovery, server-driven layout composition, search, account/profile, multi-server QuickConnect, paywall, and compliance flows—all without tying presentation to one backend API. `@openwebclient/ui-catalog` ships 26 composable `<sbc-*>` Custom Elements communicating strictly via properties and bubbling `CustomEvent`s.

- **Package Directory:** `packages/ui-catalog/`
- **Dependencies:** `@openwebclient/backend-contract`, `@openwebclient/core`, `@openwebclient/platform`, `@openwebclient/ui-kit`

## Install

```bash
npm install @openwebclient/ui-catalog
```

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **Virtualized Rail (`<sbc-recycler-rail>`)** = mounts only the visible horizontal slice of items plus a small `overscan` buffer so 10,000+ item catalogs keep constant DOM node counts · **Compliance Gate** = blocking flow for forced app updates, ToS re-acceptance, or expired sessions evaluated by `@openwebclient/core` `evaluateComplianceGate()`.

### Virtual Window Options (`ComputeVirtualWindowOptions`, `computeVirtualWindow`)

| Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- |
| `totalItems` | `number` | `0` | Floored and clamped to `>= 0`; `0` returns `{ startIndex: 0, endIndex: -1, visibleCount: 0, offsetPx: 0, totalWidthPx: 0 }`. |
| `itemSize` | `number` | `212` | Card pitch in px; clamped to `>= 1` (`Number(itemSize) \|\| 212`). |
| `viewportSize` | `number` | `1080` | Visible track width in px; clamped to `>= itemSize`. |
| `scrollOffset` | `number` | `0` | Current horizontal scroll offset in px; clamped to `>= 0`. |
| `overscan` | `number` | `2` | Extra cards mounted before and after the visible viewport window; floored and clamped to `>= 0`. |

### Primary Custom Element Contracts (`<sbc-*>`)

#### Discovery & Virtualized Rails

| Tag | Key Properties / Attributes | Dispatched CustomEvents | Default / Notes |
| :--- | :--- | :--- | :--- |
| `<sbc-hero>` | Props: `item` (`HeroItemLike`), `autoplayPreview` (`boolean`), `fullBleed` (`boolean`) | `sbc-hero-action` | Full-bleed cinema hero with optional muted video preview (honors `prefers-reduced-motion`). |
| `<sbc-carousel>` | Props: `titleText`, `items` (`CarouselCardItem[]`) | `sbc-select-item` | Horizontal media rail with keyboard/D-pad focus support and viewport reclamation. |
| `<sbc-recycler-rail>` | Props: `titleText`, `items` (`RecyclerRailItem[]`), `itemWidth` (`number`) | `sbc-select-item` | Windowed horizontal rail powered by `computeVirtualWindow()` for 10,000+ item catalogs. |
| `<sbc-content-details>` | Prop: `item` (`ContentDetailsItem`) | `sbc-details-action`, `sbc-select-season`, `sbc-select-episode` | Detail view with season/episode picker, metadata badges, and playback actions. |
| `<sbc-catalog-filter-bar>` | Props: `filters` (`Partial<CatalogFilterState>`), `genres` (`string[]`) | `sbc-catalog-filter` | Genre, sort, and facet filter bar. |
| `<sbc-search-view>` | Props: `query`, `results` (`SearchResultItem[]`), `showVirtualKeyboard` (`boolean`); Method: `focusInput()` | `sbc-search`, `sbc-select-item` | Pairs native input with optional `<sbc-virtual-keyboard>` via `applyVirtualKeyToQuery()`. |
| `<sbc-custom-lists>` | Prop: `lists` (`CustomMediaList[]`) | `sbc-custom-list-action` | User-curated lists/collections management. |
| `<sbc-release-calendar>` | Props: `entries` (`ReleaseCalendarEntry[]`), `activeDay`, `timezone` | `sbc-calendar-action` | Simulcast / episodic release schedule grid. |
| `<sbc-trailer-preview>` | Props: `item` (`TrailerPreviewInput`), `delayMs` (`number`); Methods: `startPreview()`, `stopPreview()` | `sbc-trailer-preview` | Hover/focus delayed trailer preview card with timer cleanup on disconnect. |
| `<sbc-sdui-page>` | Props: `document`, `capabilityContext`, `killSwitches`, `featureFlags`, `experimentEngine`, `subjectId`, `banditArms`, `tagAllowlist`, `staticFallback`; Methods: `renderDocument()`, `getRenderedSections()`, `getLastResult()` | `sbc-sdui-rendered`, `sbc-sdui-action` | Allowlisted Server-Driven UI page renderer (`DEFAULT_SDUI_TAG_ALLOWLIST` + `/^sbc-[a-z0-9-]+$/` guard), `data-focus-group` 10-foot LRUD markers, and zero untrusted HTML injection. |

#### Account, Server & Profile Components

| Tag | Key Properties / Attributes | Dispatched CustomEvents | Default / Notes |
| :--- | :--- | :--- | :--- |
| `<sbc-auth-gate>` | Attrs: `mode`, `device-code`, `activation-url`; Prop: `statusMessage` | `sbc-auth-submit` | Supports email/password login, TV Device PIN, and QR activation URLs. |
| `<sbc-server-switcher>` | Props: `servers`, `activeServerId`, `quickConnectState`, `statusMessage` | `sbc-server-action`, `sbc-server-auth` | Multi-server Jellyfin/OTT picker with live QuickConnect state. |
| `<sbc-profile-switcher>` | Prop: `profiles` | `sbc-profile-select` | Multi-profile selector screen. |
| `<sbc-profile-manager>` | Props: `profiles`, `activeProfileId` | `sbc-profile-manage`, `sbc-pin-verify` | Profile CRUD + maturity PIN verification; pairs with `computeProfileDowngradePlan()`. |
| `<sbc-profile-customization>` | Prop: `config` (`ProfileCustomizationConfig`) | `sbc-profile-customize` | Composes `<sbc-avatar-picker>` (`sbc-avatar-select`) and `<sbc-backdrop-picker>` (`sbc-backdrop-select`). |
| `<sbc-metadata-editor>` | Prop: `item` (`EditableMetadataItem`) | `sbc-metadata-action` | Edit title/overview/tags or trigger server identify actions. |
| `<sbc-settings-panel>` | Props: `settings`, `deviceInfo` | `sbc-setting-change` | Playback, subtitle, and accessibility settings panel. |

#### App Lifecycle, Compliance & Paywall Flows

| Tag | Key Properties / Attributes | Dispatched CustomEvents | Default / Notes |
| :--- | :--- | :--- | :--- |
| `<sbc-paywall-plans>` | Props: `plans` (`SubscriptionPlan[]`), `billingProvider` (`BillingProviderKind`), `trialEligible` (`boolean`) | `sbc-plan-select`, `sbc-iap-checkout`, `sbc-iap-restore` | Adapts CTA copy to `billingProvider` (`tizen-checkout`, `webos-store`, `playstation-store`, `xbox-store`, `web-qr`). |
| `<sbc-compliance-gate>` | Prop: `config` (`ComplianceGateConfig`) | `sbc-compliance-action` | Renders forced-update, ToS acceptance, or session-expired gate screens. |
| `<sbc-onboarding-splash>` | Attrs: `mode`, `app-name`, `status`; Prop: `steps` (`OnboardingStep[]`) | `sbc-onboarding-action` | First-run welcome / feature tour flow. |
| `<sbc-account-migration>` | Props: `mode` (`AccountMigrationMode`), `legacyBrand`, `statusMessage` | `sbc-account-migration` | Guided legacy-to-unified account migration flow. |
| `<sbc-settings-router>` | Props: `settings`, `deviceInfo`; Method: `renderActivePane()` | `sbc-setting-change`, `sbc-privacy-action` | Multi-pane settings & GDPR/CCPA privacy router. |
| `<sbc-end-slate>` | Prop: `endSlateData` (`EndSlateConfig`) | `sbc-endslate-action` | Post-play Up-Next countdown and recommendations overlay. |
| `<sbc-error-screen>` | Prop: `errorInfo` (`ErrorScreenInfo`) | `sbc-error-recovery` | Renders support code, business-restriction vs. technical guidance, and retry/back CTA. |

### Resolution Precedence & Failure Modes

- **Null-Safe Data Guards:** Every list/object setter (`items`, `servers`, `profiles`, `plans`, `results`, `entries`, `lists`) safely coerces `null`/`undefined` to empty arrays or default states without throwing on initial render.
- **Virtual Window Clamping:** `computeVirtualWindow()` guards negative/NaN inputs (`safeTotal >= 0`, `safeItemSize >= 1`, `safeViewport >= safeItemSize`, `safeScroll >= 0`, `safeOverscan >= 0`) so out-of-range scroll events never slice invalid indices.
- **Deterministic Teardown:** All 26 components extend `BaseElement` (`@openwebclient/ui-kit`), clearing preview timers, observers, and image/video elements automatically on DOM removal.
- **SDUI Tag Allowlist & Security Contract:** `<sbc-sdui-page>` resolves `componentType` exclusively through `buildSafeSduiTagAllowlist()` (enforcing `SAFE_SDUI_TAG_PATTERN = /^sbc-[a-z0-9-]+$/`), never creates arbitrary HTML tags (`script`, `iframe`, `object`), sanitizes all props via `sanitizeSduiProps()`, and falls back to `staticFallback` on malformed JSON with `0` uncaught errors. See [`@openwebclient/core/sdui` Data Contract & Before-vs-After TV ROI](../core/README.md#server-driven-ui-sdui-layout-engine-openwebclientcoresdui).

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/ui-catalog`.

- **Related UI Packages:** [← `@openwebclient/ui-kit`](../ui-kit/README.md) · [`@openwebclient/ui-player` →](../ui-player/README.md) · [`@openwebclient/ui-ecosystem` →](../ui-ecosystem/README.md)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Architecture Overview →](../../docs/architecture.md) · [Visual Demo →](../../DEMO.md)
