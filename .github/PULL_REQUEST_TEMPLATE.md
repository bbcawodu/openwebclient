## PR Checklist

> **Architecture / Contract Gate:** New components, DeviceContext capability additions, or event contract changes must go through design / TDD review before implementation.

- [ ] **Overview Added**
- [ ] **Issue / Ticket Linked**
- [ ] **Description Write-up Completed** (decisions, investigations, rejected approaches, and system impact)
- [ ] **Testing Instructions Added** (reproducible against the deployed ephemeral preview URL, not just `localhost`)
- [ ] **Unit & Integration Tests Added / Updated**
- [ ] **Zero React / Zero Vue Invariant Preserved** (plain JS + Web Components + event-based/reactive primitives only)

## Linked Issue / Ticket

- Closes #

## Overview

<!-- One-line summary of what this PR changes. -->

## Description

<!-- What changed, why, investigations performed, approaches rejected, and system-level impact. -->

## Reviewer Roles

- **Major Reviewer (Domain Expert):** `@handle` — Verify happy & sad testing instructions on the deployed preview + deep architecture review.
- **Minor Reviewer:** `@handle` — Code review (clarity, naming, docs, accessibility).

## Testing Instructions

**Deployed Ephemeral Preview URL:** `https://<preview-domain>/previews/pr-<number>/`

### Happy Paths
1. Open the deployed preview URL above and verify target switching across Desktop Browser, Smart TV, and Game Console profiles.

### Sad Paths / Edge Cases
1. Verify error handling, missing asset `404`s, or unauthorized preview gating behavior.

## Operational Readiness Checklist

- [ ] `npm run quality:check` passes (`@build-once-spa/deploy-cli`).
- [ ] `npm run build` and `npm test` pass with zero failures.
- [ ] Live preview verified over HTTPS (`version.json` SHA matches PR head; zero browser console errors).
- [ ] Verified across Pointer (desktop/mobile), Spatial LRUD (Smart TV), and Gamepad (console) input flows.
- [ ] **AI-Assisted Review & Verification (`RFC-004`):** Any AI-assisted code was reviewed line-by-line by the PR author, verified post-edit, and contains zero leaked secrets, fabricated claims, or placeholder stubs.
