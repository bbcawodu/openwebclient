<div align="center">

# Security Policy

**`shared-browser-client-components` — Supported versions, responsible disclosure & security boundaries**

[![Back to README](https://img.shields.io/badge/Docs-README-0ea5e9.svg)](./README.md)
[![Contributing](https://img.shields.io/badge/Docs-Contributing-6366f1.svg)](./CONTRIBUTING.md)

[<kbd>&nbsp;README&nbsp;</kbd>](./README.md) [<kbd>&nbsp;Codebase Tour&nbsp;</kbd>](./CODEBASE_TOUR.md) [<kbd>&nbsp;Demo&nbsp;</kbd>](./DEMO.md) [<kbd>&nbsp;Architecture&nbsp;</kbd>](./docs/architecture.md) [<kbd>&nbsp;Contributing&nbsp;</kbd>](./CONTRIBUTING.md) [<kbd>&nbsp;Security&nbsp;</kbd>](./SECURITY.md) [<kbd>&nbsp;Code of Conduct&nbsp;</kbd>](./CODE_OF_CONDUCT.md)

</div>

> [!CAUTION]
> Please do **not** report security vulnerabilities through public GitHub issues. Use private vulnerability reporting or contact maintainers directly.

## Supported Versions

Security fixes are maintained on the active `main` branch and latest minor release:

| Version | Supported |
| :--- | :--- |
| `0.1.x` / `main` | Yes |
| `< 0.1.0` | No |

---

## Reporting a Vulnerability

**Do not open public GitHub issues for suspected security vulnerabilities.**

Instead, report vulnerabilities privately through GitHub Security Advisories (Repository **Security -> Advisories -> Report a vulnerability**) or direct maintainer contact.

### Required Report Details
To ensure rapid triage, every report must include:

1. **Affected area:** Exact module/component (e.g., `src/media/subtitleParser.ts`, `src/backend/httpClient.ts`, `src/media/drm/`).
2. **Impact assessment:** What an attacker can achieve (e.g., XSS via crafted subtitle cue, token leakage across origins, SSRF/beacon abuse, DRM key/session exposure).
3. **Human-validated Proof of Concept (PoC):** Minimal, reproducible input or unit test demonstrating the issue. Raw, unverified output from automated vulnerability scanners or LLM-generated reports without a working PoC will be closed without triage.
4. **Environment details:** Node.js version, target browser/TV runtime, and adapter flavor (`ott`, `jellyfin`, or `inMemory`).

---

## Security Boundaries & Hardening Guarantees

- **Subtitle & XML Sanitization:** `src/media/subtitleParser.ts` strips HTML `<script>` / dangerous tags and ASS override payloads before rendering captions; `src/media/ads/vastParser.ts` parses VAST XML without DOM `innerHTML` execution.
- **Auth Token & Refresh Isolation:** `src/backend/httpClient.ts` deduplicates 401 refresh calls in-flight without logging bearer/refresh tokens to telemetry sinks.
- **No Secrets in Build Outputs:** `version.json`, Workbench assets, and `dist-lib/` never embed API keys, credentials, or private tokens.
- **Platform Isolation:** Components operate inside Shadow DOM and never evaluate dynamic code strings (`eval`, `new Function`).
