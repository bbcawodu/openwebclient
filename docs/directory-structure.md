# Directory Structure (`shared-browser-client-components`)

Every source directory follows RFC-001 modularity rules: files stay `<= 150 LOC`, each subdirectory exports a barrel `index.ts`, and tests sit alongside their owning domain in `__tests__/` or in top-level `tests/`.

```text
shared-browser-client-components/
├── .github/
│   ├── ISSUE_TEMPLATE/             # Bug report & feature request templates
│   ├── PULL_REQUEST_TEMPLATE.md    # Enforced by @build-once-spa/deploy-cli quality:check
│   └── workflows/
│       └── preview-release.yml     # Reusable Build-Once-SPA-Platform preview/release workflow
├── docs/                           # Architecture, directory map, testing/CI, localization guides
├── scripts/
│   └── build-workbench.mjs         # Builds Workbench SPA via @build-once-spa/vite + version.json
├── src/
│   ├── index.ts                    # Public package barrel (re-exports all 5 domains)
│   ├── core/                       # EventBus, reactive signals/store, i18n, complianceGate, networkMonitor,
│   │   ├── errorManager/           #   error classification & recovery mapping
│   │   ├── router/                 #   ClientRouter, deepLinkCoordinator, pageStateSaver
│   │   ├── store/                  #   ReactiveStore, defaultState, slice updates, selectors
│   │   └── web/                    #   PersistedStorage, PwaManager, SeoMetadataManager, ThemeManager
│   ├── platform/                   # DeviceContext (14 targets), input, spatial nav, OEM hooks & billing
│   │   ├── automation/             #   Opt-in Suitest / Appium / Playwright automation bridge
│   │   ├── billing/                #   DI OEM IAP checkout (Tizen/webOS/PS/Xbox/QR) & trial eligibility
│   │   ├── oemHooks/               #   Tizen Preview, Samsung network, LG System UI, remote flags, TTS
│   │   ├── constants/              #   TV remote & console keycode maps
│   │   ├── input/                  #   Unified Pointer/Touch/LRUD/Gamepad InputManager
│   │   ├── selectors/              #   Memoized platform state selectors
│   │   ├── state/                  #   Platform state helpers
│   │   └── supportedDevices/       #   Device capability tables (14 targets)
│   ├── backend/                    # MediaBackendContract & HTTP resilience
│   │   ├── contract.ts             #   Contract definition & assertMediaBackendContract()
│   │   ├── httpClient.ts           #   Single-flight 401 refresh + retry-aware JSON fetch client
│   │   ├── httpRetry.ts            #   Exponential backoff + full jitter + Retry-After parser
│   │   ├── streamingOtt/           #   Commercial Streaming OTT / SVOD REST adapter
│   │   ├── jellyfin/               #   Jellyfin Server REST API + persistent WebSocket /socket client
│   │   └── inMemory/               #   Zero-network deterministic DI adapter ('ott' | 'jellyfin')
│   ├── media/                      # Adaptive playback, DRM, ads, QoE & ecosystem controllers
│   │   ├── ads/                    #   VAST XML parser, SSAI timeline/seek-lock, Google PAL nonce
│   │   ├── driver/                 #   HTML5 <video> driver + Smart TV MSE micro-gap recovery
│   │   ├── drm/                    #   W3C EME controller + HDCP output-restricted handling
│   │   ├── jellyfin/               #   Tiled Trickplay sprites, DeviceProfile prober, libass bridge & MediaSegments
│   │   ├── playback/               #   Reactive PlaybackEngine state machine
│   │   ├── plugins/                #   QoE beacon transport, keep-alive lease loop, telemetry plugins
│   │   ├── selectors/              #   Playback & media state selectors
│   │   ├── shaka/                  #   Google Shaka Player DASH/HLS/DRM adapter
│   │   ├── utils/                  #   Media helpers
│   │   └── watchers/               #   Playback watchers
│   ├── packaging/                  # 14 granular @openclient/* package specs & manifest builder
│   └── components/                 # 54 modular Custom Elements (sbc-*) + registry.ts
│       ├── atoms/                  #   badge, progress-bar, spinner, empty-state, qr-code, media-card, pagination, confirm-dialog
│       ├── primitives/             #   button, modal, side-nav, keyboard, notifications, version, responsive-image, devtools-overlay
│       ├── discovery/              #   sbc-hero, sbc-carousel, sbc-content-details, sbc-search-view
│       ├── recycler/               #   sbc-recycler-rail (virtualized DOM window)
│       ├── account/                #   auth-gate, avatar/backdrop pickers, profiles, server-switcher, metadata-editor, settings
│       ├── flows/                  #   compliance-gate, onboarding-splash, paywall, profile-manager, error, end-slate
│       ├── video-player/           #   sbc-video-player + BIF thumb preview, rating overlay, live DVR
│       └── ecosystem/              #   live-tv, live-countdown, syncplay, audio, music-hub, book-reader, photo-viewer,
│                                   #   downloads, cast, subtitle-previewer, admin-dashboard, server-admin-console, setup-wizard
├── tests/                          # Cross-domain integration & live Workbench Chromium smoke tests
├── workbench/                      # Standalone TypeScript demo/QA Workbench SPA
├── tsconfig.json                   # Strict library compilation -> dist-lib/
├── tsconfig.workbench.json         # Strict Workbench compilation -> dist-workbench/
└── package.json                    # Package exports map & scripts
```
