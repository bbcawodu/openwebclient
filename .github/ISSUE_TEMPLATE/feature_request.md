---
name: Feature Request
about: Propose a new component, media capability, or backend contract extension
title: "[Feature]: "
labels: enhancement
---

## Problem Statement
What concrete limitation, platform gap, or operational cost does this proposal solve?

## Proposed Solution
Describe the desired API, Custom Element (`sbc-*`), controller, or `MediaBackendContract` addition.

## Affected Layers
- [ ] `src/core/` (EventBus, Store, I18n, Router, Plugins)
- [ ] `src/platform/` (`DeviceContext`, Input, Spatial Navigation)
- [ ] `src/backend/` (`MediaBackendContract`, OTT / Jellyfin / InMemory adapters)
- [ ] `src/media/` (Shaka MSE/EME, DRM, Ads/SSAI, BIF, QoE, Keep-Alive)
- [ ] `src/components/` (`sbc-*` Web Components)

## Invariants Checklist
- [ ] Framework-agnostic (zero React, zero Vue)
- [ ] Strictly typed TypeScript (zero `any`, zero `@ts-*` suppressions)
- [ ] Compatible with all 3 backend adapter flavors or gracefully capability-gated
- [ ] Respects RFC-001 modularity (`<= 150 LOC` per module, selector-only state reads)
