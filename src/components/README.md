<div align="center">

# UI Components Domain (`src/components/`)

**60 zero-framework Custom Elements (`<sbc-*>`) organized into modular UI kit atoms/primitives, composable video player, virtualized catalog/discovery/auth flows, and opt-in streaming ecosystem verticals.**

![Packages: 5](https://img.shields.io/badge/Emitted%20Packages-5-0ea5e9.svg)
![Zero React/Vue](https://img.shields.io/badge/Framework-Zero%20React%2FVue-22c55e.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

[<kbd>&nbsp;Repo Overview&nbsp;</kbd>](../../README.md) [<kbd>&nbsp;Live Demo&nbsp;</kbd>](../../DEMO.md) [<kbd>&nbsp;Codebase Tour&nbsp;</kbd>](../../CODEBASE_TOUR.md) [<kbd>&nbsp;Package Specs&nbsp;</kbd>](../packaging/packageSpecs.ts)

</div>

---

## Subdirectory → Published Package Map

Emitted into `dist-packages/` via [`src/packaging/packageSpecs.ts`](../packaging/packageSpecs.ts) so apps import only the UI families they need:

| Published Package | Source Subdirs | Key Subpaths / Scope |
| :--- | :--- | :--- |
| **`@openwebclient/ui-kit`** | `atoms/`, `primitives/`, `domUtils`, `tokens` | `./tokens`, `./dom-utils`, `BaseElement` |
| **`@openwebclient/ui-player`** | `video-player/` | `<sbc-video-player>`, QoS HUD, BIF preview, skip/live badges |
| **`@openwebclient/ui-catalog`** | `discovery/`, `recycler/`, `account/`, `flows/` | Rails, virtualized recycler, auth/server pickers, paywall/compliance |
| **`@openwebclient/ui-ecosystem`** | `ecosystem/` | `./live-tv`, `./music`, `./books`, `./admin`, `./syncplay` |
| **`@openwebclient/all`** | Umbrella re-export | Convenience meta-package combining all 13 `@openwebclient/*` packages |

```bash
npm run build:lib && node --test src/components/__tests__/*.test.mjs
```
