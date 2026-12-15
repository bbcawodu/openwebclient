<div align="center">

# Media Domain (`src/media/`)

**Zero-framework playback orchestration, Shaka MSE/EME + FairPlay/AVPlay drivers, VLC/YouTube network stream adapters, client/SSAI ads, BIF/Trickplay, subtitles, and offline CBZ/EPUB/PDF book decoders.**

![Packages: 4](https://img.shields.io/badge/Emitted%20Packages-4-0ea5e9.svg)
![Zero Shaka Core](https://img.shields.io/badge/media--core-Zero%20Shaka-22c55e.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

[<kbd>&nbsp;Repo Overview&nbsp;</kbd>](../../README.md) [<kbd>&nbsp;Live Demo&nbsp;</kbd>](../../DEMO.md) [<kbd>&nbsp;Codebase Tour&nbsp;</kbd>](../../CODEBASE_TOUR.md) [<kbd>&nbsp;Package Specs&nbsp;</kbd>](../packaging/packageSpecs.ts)

</div>

---

## Why There Is No Nested `src/media/package.json`

`src/media/` is **not** a single npm package—it is **4 independently publishable `@openwebclient/*` packages** emitted deterministically into `dist-packages/` by [`src/packaging/packageSpecs.ts`](../packaging/packageSpecs.ts) (`npm run packages:prepare`). Keeping manifests generated from one single source of truth avoids dual-manifest drift, keeps `shaka-player` strictly isolated to `@openwebclient/media-shaka`, and prevents Node ESM nested package-boundary conflicts inside `src/`.

---

## Subdirectory → Published Package Map

| Published Package | Source Subdirs / Files | Runtime Dependencies | Install Command |
| :--- | :--- | :--- | :--- |
| **`@openwebclient/media-core`** | `playback/`, `plugins/`, `selectors/`, `watchers/`, `jellyfin/`, `network/` *(VLC/YouTube)*, `utils/`, `bifParser`, `subtitleParser`, `syncPlayController`, `castController`, `downloadManager` | `@openwebclient/core`, `@openwebclient/platform` *(zero Shaka)* | `npm install @openwebclient/media-core` |
| **`@openwebclient/media-shaka`** | `shaka/`, `drm/` *(FairPlay/HDCP/offline)*, `driver/` *(AVPlay/Shaka engine)* | `@openwebclient/media-core`, `shaka-player` | `npm install @openwebclient/media-shaka` |
| **`@openwebclient/media-ads`** | `ads/` *(VAST/VMAP/IMA/OMID/TrueX/SSAI/PAL)* | `@openwebclient/core`, `@openwebclient/media-core` | `npm install @openwebclient/media-ads` |
| **`@openwebclient/media-books`** | `books/` *(CBZ/EPUB/PDF decoders + ZIP-slip guards)* | None *(zero runtime deps)* | `npm install @openwebclient/media-books` |

---

## Targeted Verification, Publishing & Demos

```bash
# Run media-domain unit tests (playback, Shaka/DRM, ads, BIF/subtitles, books, VLC/YouTube network streams)
npm run build:lib && node --test src/media/__tests__/*.test.mjs

# Emit all 4 @openwebclient/media-* packages (with generated package.json + README.md) and inspect topological plan
npm run publish:plan

# Publish to an injectable registry (local Verdaccio, GitHub Packages, CodeArtifact, or npmjs)
NPM_REGISTRY_URL=http://127.0.0.1:4873/ npm run publish:packages
```

For visual walkthroughs and interactive workbench playback demos, see the canonical [DEMO.md](../../DEMO.md).
