<div align="center">

# AGENTS.md — OpenWebClient Shared Browser Components

**AI agent operating contract for zero-framework strict-TypeScript Custom Elements (`sbc-*`), capability contracts, media plugins, and granular `@openclient/*` packages.**

**Jump to:** &nbsp; [**🏠 README →**](./README.md) &nbsp;·&nbsp; [**🗺️ Codebase Tour →**](./CODEBASE_TOUR.md) &nbsp;·&nbsp; [**🎬 Demo →**](./DEMO.md) &nbsp;·&nbsp; [**🏗️ Architecture →**](./docs/architecture.md)

</div>

---

## Governing Standards & Mechanical Invariants

Follow **RFC-001 v2.5**, **RFC-002 v1.5**, and **RFC-003 v1.5** across every edit:

- **Zero-Framework & Zero-Platform-Awareness (`MUST`):** Zero `react` or `vue` imports; zero `navigator.userAgent`, `window.tizen`, `window.webOS`, `window.VIZIO`, `window.Hisense`, or raw `fetch()` / `eval()` inside `components/` or `views/`. Read state exclusively through `select*` selectors.
- **Strict TypeScript & Modularity (`MUST`):** Zero `: any` or `@ts-*` suppressions; `<= 150 LOC` soft / `<= 250 LOC` hard ceiling per non-test file; one exported class per file; barrel `index.ts` in every source directory; RFC-001 §7.5 contract JSDoc and phase-separated blank lines.
- **Legacy Smart TV, RTL & Defensive Error Hygiene (`MUST` / `SHOULD`):**
  - Assign `this.cause = cause` explicitly on `Error` subclasses (`HttpApiError`) rather than relying solely on ES2022 `super(message, { cause })`.
  - Zero silent empty `catch {}` blocks in production code; guard untrusted iterables and handle empty user collections gracefully.
  - Log non-critical background enrichment failures (`watch-history`, `skip-cues`, `presence`) via `console.warn` and expected `BEX-*` gates via `info` — never `console.error`.
  - Use RTL-safe CSS logical properties (`inset-inline-start`/`end`, `border-inline-start`), viewport-clamped overlays, universal `BaseElement` disconnect teardown, and `createViewportReclaimer` focus-pinned reclamation.
- **Package Inspectability, Filesystem Bijection & Toolchain (`MUST` / `SHOULD`):** Every granular `@openwebclient/*` package lives directly under `packages/<pkg>/` (`packages/ui-catalog/src/account/SbcAuthGate.ts` → `@openwebclient/ui-catalog`) using bare `@openwebclient/*` cross-package imports; keep `.nvmrc` aligned with `package.json` `"engines"`, preserve `"src"` + `.d.ts.map` + `"@openclient/source"` in every workspace `package.json`, and wire new components in `packages/all/src/registry.ts`.
- **Cold-Start UX, Cinema-Grade UI Craft & Verified Onboarding Walkthroughs (`MUST` / `SHOULD`):** Never guess or fabricate manual cloud/web UI wizard buttons in docs — verify current official docs and spell out every screen/field/cue explicitly; use reusable `@openwebclient/ui-kit` cold-start primitives (`<sbc-cold-start-banner>`, `<sbc-before-after-card>`, `<sbc-audit-trace-panel>`), apply `RFC-001 Section 10.8` Cinema-Grade UI Craft (adaptive nav chrome, neutral `#0b0c10` surfaces + hairline inner rims, monochrome `1.75px`-stroke SVGs, hidden DevTools, `0.00 CLS` motion), and end docs with **Where to Go Next** footers.
- **Quantitative Comparative Analysis — Adoption & Pedagogical (`SHOULD` — RFC-001 Section 10.7):** Pair Before-vs-After comparative analysis (including trade-offs) with assumption-stated dollar (`$/yr`), engineering-time (`eng-hrs/yr`), and concrete operational/pedagogical metrics (e.g., RAM ceiling, `0.00 CLS`, bundle size) in adoption docs and demos.
- **AI Governance & Zero-Stub/Zero-Fabrication Discipline (`MUST` — [RFC-004](https://github.com/bbcawodu/engineering-rfcs/blob/main/rfcs/rfc-004/README.md)):** Never claim build/test/deploy checks pass without running them *after* the final edit; zero unimplemented `TODO: implement` / `Not implemented` stubs in production code; zero fabricated URLs, benchmarks, or UI labels; keep blocking CI gates strictly deterministic (`FM-2`) and irreversible actions human-gated.

## Required Verification Before Completing Changes

```bash
npm run typecheck && npm run lint && npm run build && npm run build:legacy && npm test && npm run coverage:gate && npm run quality:check
```
