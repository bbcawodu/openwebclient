<div align="center">

# Contributing to `shared-browser-client-components`

**Architecture, strict TypeScript, RFC-001 modularity, localization & pull-request guidelines**

[![Back to README](https://img.shields.io/badge/Docs-README-0ea5e9.svg)](./README.md)
[![Code of Conduct](https://img.shields.io/badge/Community-Code%20of%20Conduct-6366f1.svg)](./CODE_OF_CONDUCT.md)
[![Security Policy](https://img.shields.io/badge/Security-Policy-ef4444.svg)](./SECURITY.md)

[<kbd>&nbsp;README&nbsp;</kbd>](./README.md) [<kbd>&nbsp;Codebase Tour&nbsp;</kbd>](./CODEBASE_TOUR.md) [<kbd>&nbsp;Demo&nbsp;</kbd>](./DEMO.md) [<kbd>&nbsp;Architecture&nbsp;</kbd>](./docs/architecture.md) [<kbd>&nbsp;Contributing&nbsp;</kbd>](./CONTRIBUTING.md) [<kbd>&nbsp;Security&nbsp;</kbd>](./SECURITY.md) [<kbd>&nbsp;Code of Conduct&nbsp;</kbd>](./CODE_OF_CONDUCT.md)

</div>

> [!IMPORTANT]
> If you are planning a major architectural change or new component family, please open an issue first so we can align on the `MediaBackendContract` and `@openwebclient/*` package boundaries before writing code.

---

## Prerequisites & Local Setup

1. Install **Node.js `>= 22.18.0`** and **npm `>= 10`**.
2. Clone the repository alongside `build-once-spa-platform` (or resolve published `@build-once-spa/*` packages) and install dependencies:

```bash
npm install
npm run typecheck
npm run build
npm test
```

---

## Engineering & Coding Standards

### 1. Strict TypeScript (Zero Escape Hatches)
- All library and workbench source code is authored in **TypeScript** with `strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, `useUnknownInCatchVariables`, `isolatedModules`, `noImplicitOverride`, and `noFallthroughCasesInSwitch`.
- **Forbidden escape hatches:** `: any`, `as any`, `@ts-ignore`, `@ts-expect-error`, and `@ts-nocheck` are prohibited in `src/` and `workbench/`.
- Use `unknown` with explicit type guards at untrusted boundaries (JSON responses, DOM events, XML/subtitle parsers).
- Keep all relative ESM imports explicit with `.js` extensions inside TypeScript files so emitted `dist-lib/` works natively in browsers and Node.

### 2. Framework-Agnostic & Vendor-Neutral Invariants
- **Zero React and zero Vue:** Do not introduce React, Vue, Angular, or third-party UI frameworks. Components must use standard Custom Elements (`HTMLElement` + Shadow DOM) and `CustomEvent`.
- **Vendor-neutral branding:** Keep all copy, identifiers, and fixtures unbranded ("OpenClient").
- **Backend Dependency Injection:** Never hardcode vendor REST endpoints inside components or controllers. Extend `MediaBackendContract` in `src/backend/contract.ts` and implement support across `streamingOtt`, `jellyfin`, and `inMemory` adapters.

### 3. RFC-001 Modularity & State Discipline
- **File size budget:** Non-test source files must stay `<= 150 LOC`. Split cohesive helpers, styles, templates, or event binders into sibling modules inside a directory.
- **One exported class per file:** Each Web Component or class module exports at most one class.
- **Barrel exports (`index.ts`):** Every source subdirectory must expose an `index.ts` barrel. Never leave duplicate sibling shims (e.g., `foo.ts` alongside `foo/`).
- **Selector-only state reads:** Read store slices through exported selector functions (`src/platform/selectors/`, `src/media/selectors/`, `src/core/store/`), not ad-hoc nested `store.getState().*` chains.
- **Platform isolation:** Keep `navigator.userAgent`, TV/console vendor globals, and capability detection strictly inside `src/platform/`. Never read `navigator.userAgent` directly inside `src/components/` or `src/media/`.

---

## Localization Contributions

- `en-US` in `src/core/locales.ts` is the canonical source dictionary.
- Always add new keys to `en-US` first and preserve interpolation placeholders (e.g., `{count}`, `{title}`) across all locales (`es-419`, `fr-FR`, `de-DE`, `pt-BR`, `ja-JP`, `ar-SA`).
- Verify RTL rendering (`dir="rtl"`) when modifying layout or strings used with `ar-SA`. See [docs/localization.md](docs/localization.md) for details.

---

## Pull Request Process

1. **Keep PRs focused:** One logical feature, bug fix, or refactor per pull request.
2. **Complete the PR template:** `.github/PULL_REQUEST_TEMPLATE.md` is verified automatically by `npm run quality:check`.
3. **Add or update tests:** Every new behavior or bug fix must include unit tests under `src/**/__tests__/*.test.mjs` or integration tests under `tests/`.
4. **Verify before opening a PR:**

```bash
npm run typecheck
npm run build
npm run quality:check
npm test
```

All checks must pass cleanly with zero warnings or skipped assertions.
