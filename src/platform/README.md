<div align="center">

# Platform Domain (`src/platform/`)

**Quarantined device detection for 14 client targets, safe-default `DeviceContext` contracts, spatial LRUD/gamepad/pointer input (`gamepad.index`-isolated), OEM hooks/TTS, and Tizen/webOS/Console IAP billing.**

![Package: @openwebclient/platform](https://img.shields.io/badge/Package-%40openwebclient%2Fplatform-0ea5e9.svg)
![Targets: 14](https://img.shields.io/badge/Targets-14-22c55e.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

[<kbd>&nbsp;Repo Overview&nbsp;</kbd>](../../README.md) [<kbd>&nbsp;Live Demo&nbsp;</kbd>](../../DEMO.md) [<kbd>&nbsp;Codebase Tour&nbsp;</kbd>](../../CODEBASE_TOUR.md) [<kbd>&nbsp;Package Specs&nbsp;</kbd>](../packaging/packageSpecs.ts)

</div>

---

## Architectural Invariant & Package Boundary

Per **RFC-001 §4.1 (Zero-Platform-Awareness Law)**, this directory is the **sole boundary** permitted to inspect `navigator.userAgent` or vendor globals (`window.tizen`, `window.webOS`, `window.VIZIO`). Emitted as **`@openwebclient/platform`** via [`src/packaging/packageSpecs.ts`](../packaging/packageSpecs.ts):

- **Install:** `npm install @openwebclient/platform` (depends on `@openwebclient/core`, `@build-once-spa/runtime-base-path`)
- **Verify:** `npm run build:lib && node --test src/platform/__tests__/*.test.mjs`
