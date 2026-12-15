<div align="center">

# Backend Domain (`src/backend/`)

**Dependency-injected `MediaBackendContract`, resilient HTTP client/sanitizer, multi-server registry, in-memory test adapter, Jellyfin REST/WebSocket `/socket` adapter, and Streaming OTT adapter.**

![Packages: 3](https://img.shields.io/badge/Emitted%20Packages-3-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

[<kbd>&nbsp;Repo Overview&nbsp;</kbd>](../../README.md) [<kbd>&nbsp;Live Demo&nbsp;</kbd>](../../DEMO.md) [<kbd>&nbsp;Codebase Tour&nbsp;</kbd>](../../CODEBASE_TOUR.md) [<kbd>&nbsp;Package Specs&nbsp;</kbd>](../packaging/packageSpecs.ts)

</div>

---

## Subdirectory → Published Package Map

Emitted as **3 independent `@openwebclient/*` packages** via [`src/packaging/packageSpecs.ts`](../packaging/packageSpecs.ts) so consumers install only their chosen backend driver:

| Published Package | Source Scope | Install |
| :--- | :--- | :--- |
| **`@openwebclient/backend-contract`** | `contract`, `httpClient`, `httpRetry`, `dataSanitizer`, `serverRegistry`, `inMemory/` | `npm install @openwebclient/backend-contract` |
| **`@openwebclient/backend-jellyfin`** | `jellyfin/` *(REST + WebSocket `/socket`, QuickConnect, Live TV, SyncPlay, Admin)* | `npm install @openwebclient/backend-jellyfin` |
| **`@openwebclient/backend-ott`** | `streamingOtt/` *(SVOD/OTT catalog, profiles, single-flight 401 token refresh)* | `npm install @openwebclient/backend-ott` |

```bash
npm run build:lib && node --test src/backend/__tests__/*.test.mjs
```
