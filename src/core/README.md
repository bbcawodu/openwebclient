<div align="center">

# Core Domain (`src/core/`)

**Zero-framework reactive primitives, typed EventBus, router, i18n, 5-tier `ErrorManager`, TCF/OneTrust consent, telemetry sinks, PWA service-worker generator, SSR renderer, and WCAG accessibility auditor.**

![Package: @openwebclient/core](https://img.shields.io/badge/Package-%40openwebclient%2Fcore-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

[<kbd>&nbsp;Repo Overview&nbsp;</kbd>](../../README.md) [<kbd>&nbsp;Live Demo&nbsp;</kbd>](../../DEMO.md) [<kbd>&nbsp;Codebase Tour&nbsp;</kbd>](../../CODEBASE_TOUR.md) [<kbd>&nbsp;Package Specs&nbsp;</kbd>](../packaging/packageSpecs.ts)

</div>

---

## Package Boundary & Subpath Exports

Emitted as **`@openwebclient/core`** into `dist-packages/core/` via [`src/packaging/packageSpecs.ts`](../packaging/packageSpecs.ts) (no hand-maintained `src/core/package.json` to prevent dual-source drift):

- **Main entry:** `npm install @openwebclient/core` (depends only on `@build-once-spa/runtime-base-path`)
- **Tree-shakeable subpaths:** `@openwebclient/core/{consent,telemetry,ssr,pwa,i18n,router}`

```bash
npm run build:lib && node --test src/core/__tests__/*.test.mjs src/core/errorManager/__tests__/*.test.mjs
```
