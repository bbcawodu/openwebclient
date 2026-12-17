<div align="center">

# @openwebclient/all

**Single convenience umbrella re-exporting all `@openwebclient/*` core, platform, backend, media & UI packages plus `COMPONENT_REGISTRY`.**

![Version](https://img.shields.io/badge/version-0.1.13-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Prototyping or shipping a full-stack media client across all 13 granular `@openwebclient/*` packages can require verbose dependency lists and manual `customElements.define()` boilerplate for 64 Web Components. `@openwebclient/all` provides one convenience umbrella with domain subpaths and idempotent, SSR-safe `registerAllComponents()`.

- **Package Directory:** `packages/all/`
- **Dependencies:** `@openwebclient/backend-contract`, `@openwebclient/backend-jellyfin`, `@openwebclient/backend-ott`, `@openwebclient/core`, `@openwebclient/media-ads`, `@openwebclient/media-books`, `@openwebclient/media-core`, `@openwebclient/media-shaka`, `@openwebclient/platform`, `@openwebclient/ui-catalog`, `@openwebclient/ui-ecosystem`, `@openwebclient/ui-kit`, `@openwebclient/ui-player`

## Install

```bash
npm install @openwebclient/all
```

## Subpath Exports

- `@openwebclient/all/core`
- `@openwebclient/all/platform`
- `@openwebclient/all/backend`
- `@openwebclient/all/media`
- `@openwebclient/all/ui`
- `@openwebclient/all/components`
- `@openwebclient/all/registry`

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **Umbrella Package** = a single convenience package that re-exports granular workspace packages for rapid onboarding while keeping `"sideEffects": false` for bundler tree-shaking · **Idempotent Registration** = calling `registerAllComponents()` multiple times safely skips already-defined tags instead of throwing `DOMException`.

### Registry & Registration Contract (`@openwebclient/all/registry`)

| Export | Parameter / Property | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `registerAllComponents(registry?)` | `registry` | `CustomElementsRegistryLike \| null` | Global `customElements` (if defined) else `null` | Defines every unregistered tag in `COMPONENT_REGISTRY` and returns `string[]` of newly registered tag names. |
| `COMPONENT_REGISTRY` | Frozen map | `Readonly<Record<string, CustomElementConstructor>>` | 64 `sbc-*` tags | Complete tag-to-class map across `ui-kit` (19), `ui-catalog` (25), `ui-player` (6), and `ui-ecosystem` (14). |
| `CustomElementsRegistryLike` | `get(name)` / `define(name, ctor)` | Structural subset of `CustomElementRegistry` | — | DI seam enabling deterministic Node/SSR registration tests without a live browser DOM. |

### Subpath-to-Package Re-Export Map

| Subpath | Re-Exported Packages | Detailed Contract Reference |
| :--- | :--- | :--- |
| `@openwebclient/all/core` | `@openwebclient/core` | [`packages/core/README.md`](../core/README.md) |
| `@openwebclient/all/platform` | `@openwebclient/platform` | [`packages/platform/README.md`](../platform/README.md) |
| `@openwebclient/all/backend` | `@openwebclient/backend-contract`, `@openwebclient/backend-jellyfin`, `@openwebclient/backend-ott` | [`backend-contract`](../backend-contract/README.md) · [`backend-jellyfin`](../backend-jellyfin/README.md) · [`backend-ott`](../backend-ott/README.md) |
| `@openwebclient/all/media` | `@openwebclient/media-core`, `@openwebclient/media-shaka`, `@openwebclient/media-ads`, `@openwebclient/media-books` | [`media-core`](../media-core/README.md) · [`media-shaka`](../media-shaka/README.md) · [`media-ads`](../media-ads/README.md) · [`media-books`](../media-books/README.md) |
| `@openwebclient/all/ui` & `/components` | `@openwebclient/all/registry`, `@openwebclient/ui-kit`, `@openwebclient/ui-player`, `@openwebclient/ui-catalog`, `@openwebclient/ui-ecosystem` | [`ui-kit`](../ui-kit/README.md) · [`ui-player`](../ui-player/README.md) · [`ui-catalog`](../ui-catalog/README.md) · [`ui-ecosystem`](../ui-ecosystem/README.md) |

### Resolution Precedence & Failure Modes

- **Granular vs. Umbrella Adoption:** For size-constrained Smart TV targets that do not need Shaka Player, Ad SDKs, or Book decoders, install individual `@openwebclient/*` packages directly instead of `@openwebclient/all` so unused optional dependencies (`shaka-player`) are never pulled into `node_modules`.
- **SSR / Non-DOM Safety (`registerAllComponents`):** When `registry` is `null` or lacks a callable `define` method (e.g., Node SSR), `registerAllComponents()` returns `[]` cleanly without throwing.
- **Duplicate Tag Protection:** `registerAllComponents()` checks `registry.get(tag)` before calling `registry.define(tag, ctor)`, preventing `NotSupportedError` when invoked across multiple micro-frontends or hot reloads.

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/all` and links to all 13 underlying packages.

- **Start Building:** [`@openwebclient/core` →](../core/README.md) · [`@openwebclient/ui-kit` →](../ui-kit/README.md) · [`@openwebclient/ui-player` →](../ui-player/README.md)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Architecture Overview →](../../docs/architecture.md) · [Visual Demo →](../../DEMO.md)
