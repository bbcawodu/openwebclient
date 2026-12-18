<div align="center">

# Contributing to `openwebclient` (`shared-browser-client-components`)

**End-to-end onboarding for 1:1 `packages/*` Web Components authored in maximum-strict TypeScript (consumable by both plain JS and strict TS apps), `npmjs.org` Org publishing, GitHub Pages, and AWS deployment.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![RFC v2.17: 42 Rules](https://img.shields.io/badge/Standard-RFC%20v2.17%20(42%20Rules)-0ea5e9.svg)](https://github.com/bbcawodu/engineering-rfcs)
[![14 Workspaces](https://img.shields.io/badge/Packages-14%20%40openwebclient%2F*%20%2B%20Umbrella-cb3837.svg)](#3-npm-publishing-onboarding-openwebclient--umbrella-on-npmjsorg)
[![Live Workbench](https://img.shields.io/badge/Demo-GitHub%20Pages%20Workbench-22c55e.svg)](https://openwebclient.github.io/openwebclient/)

**Jump to:** &nbsp; [**🧰 Full Stack Onboarding ↗**](https://github.com/bbcawodu/engineering-rfcs/blob/main/docs/TECH_STACK_ONBOARDING.md) &nbsp;·&nbsp; [**📖 README →**](./README.md) &nbsp;·&nbsp; [**🧭 Codebase Tour →**](./CODEBASE_TOUR.md) &nbsp;·&nbsp; [**🎬 Visual Demo →**](./DEMO.md) &nbsp;·&nbsp; [**🏛️ Architecture →**](./docs/architecture.md) &nbsp;·&nbsp; [**📐 Engineering RFCs ↗**](https://github.com/bbcawodu/engineering-rfcs) &nbsp;·&nbsp; [**🔒 Security Policy →**](./SECURITY.md) &nbsp;·&nbsp; [**🤝 Code of Conduct →**](./CODE_OF_CONDUCT.md)

</div>

> [!IMPORTANT]
> If you are proposing a new component family, theme token slice, or `MediaBackendContract` method, open an issue first so `@openwebclient/*` package boundaries and dependency-graph layers stay acyclic.

---

## Key Terms (Everyday Intuition First, Then Formal Terms)

Think of this repository as a **workshop of 14 self-contained toolkits**: every toolkit lives in its own folder under `packages/`, is authored in maximum-strict TypeScript (consumable by both plain JS and strict TS apps), and plugs cleanly into any browser or Smart TV with zero React or Vue runtime.

- **Filesystem-to-Package Bijection:** Every published `@openwebclient/*` npm package lives directly under `packages/<name>/` with its own `package.json` and `src/` folder—so finding the package that owns `SbcAuthGate` takes one glance at the directory tree (`packages/ui-catalog/src/account/SbcAuthGate.ts`).
- **Custom Elements + Shadow DOM:** Standard browser Web Components (`HTMLElement` subclasses with encapsulated styles) that work across desktop, mobile, Smart TVs, and game consoles with zero React or Vue runtime overhead.
- **Backend Dependency Injection (`MediaBackendContract`):** Passing a standardized backend adapter (`jellyfin`, `streamingOtt`, or `inMemory`) into components rather than hardcoding API URLs.
- **DAG (Directed Acyclic Graph):** A one-way dependency map with zero circular loops so packages always build and publish in deterministic topological order.
- **Granular Access Token (GAT):** Scoped `npmjs.org` token saved once at the GitHub Organization level (`NPM_TOKEN`) so CI publishes all 14 `@openwebclient/*` packages and the `shared-browser-client-components` umbrella automatically.
- **Sigstore Provenance (`--provenance`):** Cryptographic GitHub Actions build attestation published alongside each npm tarball.

### 6-Role Contributor & Review Alignment

| Role | Primary Focus in OpenClient PRs & Reviews | Key Command / Verification Surface |
| :--- | :--- | :--- |
| **Product Designer** | Cinema token fidelity (`--sbc-*`), `0` box-containment leaks across `320px–1920px`, `prefers-reduced-motion` & `forced-colors` safety | Workbench **Inspect Layout** (`Shift+D`) + **Run 0→1 Sweep** |
| **Staff Engineer** | Maximum-strict TypeScript (`0` `any`/`@ts-*`, plain JS + strict TS consumer compatibility), Smart TV gzip budgets, zero decoder/ObjectURL leaks | `npm run typecheck && npm run bench:tv && npm run test:coverage:gate` |
| **EM / PM** | Multi-OEM feature parity across 14 targets, shareable `?layout=` repro links, SDUI/kill-switch rollback readiness | Ephemeral PR preview URL + Workbench Guided Walkthrough |
| **CTO** | MIT vendor-neutrality, `MediaBackendContract` DI isolation, automated RFC `v2.17` (`42` rules) & OIDC/provenance governance | `npm run publish:plan && npm run rfc:score` |
| **Founder / CEO** | Single-team living-room + web reach with `$0` SDK licensing tax and `< 60s` remote incident mitigation | Root [`README.md`](./README.md#multi-perspective-deep-dive--cost-benefit-analysis) ROI matrix & live Workbench |
| **Academic / CS Researcher** | Pure Display Matrix layout function, `O(1)` 10k-item recycler cardinality, acyclic 14-package DAG, reproducible CI soak invariants | `npm run graph:impact -- <file>` + `tests/displayMatrix.test.ts` |

---

## 1. Local Prerequisites & Workspace Setup

Install the pinned toolchain before running any commands:

- **Node.js:** `>= 22.18.0` (pinned in [`.nvmrc`](./.nvmrc) — run `nvm use`)
- **npm:** `>= 10`
- **GitHub CLI (`gh`):** optional, for inspecting CI runs and opening PRs

Because `@build-once-spa/*` packages are published on public `npmjs.org`, this repository installs and verifies cleanly as a standalone checkout (no sibling `file:../` repo required):

```bash
git clone https://github.com/openwebclient/openwebclient.git
cd openwebclient
nvm use
npm ci
npm run typecheck
npm run lint
npm run build
npm run build:legacy
npm run test:coverage:gate
npm run quality:check
```

### Inspecting Package Ownership & Downstream Blast Radius

To see which atomic `@openwebclient/*` package owns a file and which downstream packages depend on it:

```bash
npm run graph:impact -- packages/ui-catalog/src/account/SbcAuthGate.ts
```

---

## 2. Engineering & Coding Standards (`RFC-001 / RFC-005 v2.17` — `42` Rules & `RFC-003 v1.7`)

### Maximum-Strict TypeScript (Plain JS & Strict TS Consumable, Zero Escape Hatches)
- Authored in maximum-strict TypeScript (consumable by both plain JS and strict TS apps via compiled ES2022 + ES2017 `./legacy` ESM and `.d.ts`/`.d.ts.map` declarations).
- Compiled with `strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, `useUnknownInCatchVariables`, `isolatedModules`, `noImplicitOverride`, and `noFallthroughCasesInSwitch`.
- Never use `: any`, `as any`, `@ts-ignore`, `@ts-expect-error`, or `@ts-nocheck`.
- Assign `this.cause` explicitly in custom `Error` subclasses for ES2017 Smart TV compatibility rather than relying solely on `super(message, { cause })`.

### Framework-Agnostic & Package Boundaries
- **Zero React and zero Vue:** Author components exclusively as standard `sbc-*` Custom Elements extending `BaseElement`.
- **Acyclic 14-Package DAG:** Never introduce circular imports between `packages/*`. Declare every cross-package import explicitly in that workspace's `package.json`.
- **Modularity:** Non-test source files target `<= 150 LOC` soft (`<= 250 LOC` hard ceiling), at most one exported class per file, barrel `index.ts` in every source subdirectory, and zero duplicate sibling shims.
- **Selector-only state reads & platform isolation:** Read store state only via selectors; keep `navigator.userAgent` and TV vendor globals strictly inside `packages/platform/`.
- **Lifecycle cleanup & constrained-device memory reclamation:** Clean up listeners, timers, observers, and `<video>`/`<audio>`/`<img>` elements on `disconnectedCallback()`, use `createViewportReclaimer` with focus-pinning for heavy media rails, and use RTL-safe CSS logical properties (`inset-inline-start`/`end`).
- **5-Slice Granular Styling (`packages/ui-kit/src/theme/`):** Add visual tokens across `palette`, `typography`, `shape`, `motion`, and `brand` so themes (including the default Golden Wind preset) swap cleanly at runtime.

### Localization (`packages/core/src/locales.ts`)
- Add new keys to canonical `en-US` first and preserve interpolation tokens (`{count}`, `{title}`) across `es-419`, `fr-FR`, `de-DE`, `pt-BR`, `ja-JP`, and `ar-SA`.
- Verify RTL layout (`dir="rtl"`) when changing strings or overlay positioning. See [docs/localization.md](./docs/localization.md).

---

## 3. npm Publishing Onboarding (`@openwebclient/*` & Umbrella on `npmjs.org`)

Every merge to `main` triggers `.github/workflows/publish-packages.yml`, which publishes all 14 `@openwebclient/*` workspaces in topological DAG order **first**, then publishes the root `shared-browser-client-components` umbrella **last**, with `--provenance`.

### A. One-Time Org Maintainer Setup

1. Create or verify the npm organization scope:
   - https://www.npmjs.com/org/create (org name: `openwebclient`)
2. Create a Granular Access Token on npmjs covering **both** the `@openwebclient` scope and the unscoped `shared-browser-client-components` package:
   - https://www.npmjs.com/settings/~/tokens/new
   - **Token name:** `github-org-openwebclient-publish`
   - **Packages and scopes -> Permissions:** `Read and write`
   - **Packages and scopes -> Select packages:** Select organizations -> `openwebclient` AND select package -> `shared-browser-client-components`
   - **Organizations -> Permissions:** `No access`
   - **Bypass two-factor authentication (2FA):** Checked (required for headless CI publishing)
3. Save the token once as a GitHub Organization Actions secret:
   - https://github.com/organizations/openwebclient/settings/secrets/actions
   - **Secret name:** `NPM_TOKEN`
   - **Repository access:** All repositories (or explicitly select `openwebclient`)

### B. Day-to-Day Release Workflow

1. Bump `"version"` across `packages/*/package.json`, internal `"@openwebclient/*"` dependency ranges, and root `package.json`.
2. Verify the topological publish order and dry-run locally:

```bash
npm run publish:plan
npm run publish:dry-run
```

3. Merge your PR into `main`. GitHub Actions publishes every unpublished version in DAG order and skips already-live versions automatically.
4. Once `npmjs.org` finishes indexing (~30–60s), update `best-media-software-system-ever` to consume the new version (`npm install shared-browser-client-components@latest`).

### C. Local Registry Testing (Optional Verdaccio Loop)

```bash
# Start Verdaccio from build-once-spa-platform (127.0.0.1:4873), then publish locally:
NPM_REGISTRY_URL=http://127.0.0.1:4873 npm run publish:packages
```

Never commit `.npmrc` auth tokens to Git.

---

## 4. Hosting & AWS Onboarding (Workbench & Security Plane)

- **GitHub Pages Workbench (Automatic, `$0`):** Pushes to `main` build `dist/`, run `npx build-once-spa stamp-static --platform github-pages --dist dist --base-path /openwebclient/`, and deploy to:
  - https://openwebclient.github.io/openwebclient/
- **AWS S3/CloudFront Hosting (Optional):** Uses `@build-once-spa/cdk-spa-preview` (`BuildOnceSpaConstruct`). Authenticate (`aws login` or `aws configure`), verify (`aws sts get-caller-identity`), bootstrap CDK once (`npx aws-cdk bootstrap aws://<ACCOUNT_ID>/<REGION>`), and ensure AWS CloudFront new-account verification is completed before deploying CloudFront stacks.
- **Connecting to Live AWS Security Plane (`OTT` source):** Deploy `OpenClientSecurityPlane-dev` from `openwebclient/openclient-security-plane` (which allowlists `https://openwebclient.github.io` in CORS) and enter its API Gateway URL in the Workbench source switcher.

---

## 5. Pull Request & Merge Gate Checklist

Run the full verification suite locally before opening a PR:

```bash
npm run typecheck
npm run lint
npm run build
npm run build:legacy
npm run test:coverage:gate
npm run quality:check
npm run rfc:score
npm run publish:plan
```

- **Executable RFC Compliance Gate ([RFC-001 Section 10.5 — Executable RFC Sync](https://github.com/bbcawodu/engineering-rfcs)):** PRs automatically run `.github/workflows/rfc-compliance.yml` against pinned **`v2.17`** (`42` executable AST, file-metric, pattern, and semantic rules; overrideable via `vars.RFC_REPO` / `--rfc-source`), enforcing deterministic Tier 1 `MUST` checks (`FM-1` pinned tag, `FM-2` non-blocking `--ai-advisory`, `FM-3` diff scoping, `FM-4` offline fallback).

- Complete every required section in `.github/PULL_REQUEST_TEMPLATE.md`.
- Add unit tests under `packages/<pkg>/src/__tests__/*.test.ts` and integration tests under `tests/`.
- Coverage floors (`80%` lines / `75%` branches / `80%` functions) must pass cleanly.


---

## AI-Assisted Contributions (`RFC-004`)

AI assistants are welcome under [**RFC-004 — AI Usage, Agentic Governance & Verification Invariants ↗**](https://github.com/bbcawodu/engineering-rfcs/blob/main/rfcs/rfc-004/README.md):
- **Human Ownership & Post-Edit Proof (`MUST`):** Review every AI-generated line, execute all local checks *after* your final edit, and confirm the AI verification checkbox in `.github/PULL_REQUEST_TEMPLATE.md`.
- **Zero Placeholder Stubs & Zero Fabrication (`MUST`):** Zero `TODO: implement` / `Not implemented` stubs in production code and zero fabricated URLs, benchmarks, or UI labels.
- **Data Privacy (`MUST`):** Never paste credentials, `.env` files, PII, or proprietary former-employer code into external prompts or commits.
- **Single-Source Agent Contract (`SHOULD`):** Follow [`AGENTS.md`](./AGENTS.md) and keep blocking CI checks strictly deterministic (`FM-2`).

---

## Where to Go Next

- **Status:** You have the local toolchain setup, 6-role contribution expectations, npm publishing steps, and `v2.17` (`42`-rule) PR merge checklist.
- **Next Logical Steps:** [**🏠 Back to Library README →**](./README.md) &nbsp;·&nbsp; [**🎬 Visual Demo & Boundary Proof (`DEMO.md`) →**](./DEMO.md) &nbsp;·&nbsp; [**🧭 Codebase Tour →**](./CODEBASE_TOUR.md)
