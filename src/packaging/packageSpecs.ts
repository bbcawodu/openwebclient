export type PackageSourceKind =
  | { type: 'domain'; subdir: 'core' | 'platform' }
  | { type: 'domain-slice'; domain: 'backend' | 'media'; files?: ReadonlyArray<string>; subdirs: ReadonlyArray<string> }
  | { type: 'ui-kit'; subdirs: ReadonlyArray<string> }
  | { type: 'component-family'; subdirs: ReadonlyArray<string> }
  | { type: 'umbrella' };

/** Publishable `@openwebclient/*` package descriptor defining source layout, subpath exports, and dependency graph. */
export interface ComponentPackageSpec {
  readonly id: string;
  readonly name: string;
  readonly dirName: string;
  readonly description: string;
  readonly source: PackageSourceKind;
  readonly internalDeps: ReadonlyArray<string>;
  readonly externalDeps: Readonly<Record<string, string>>;
  readonly subpathExports?: Readonly<Record<string, string>>;
}

export const COMPONENT_PACKAGE_SCOPE = '@openwebclient';

const BOSP_RUNTIME_DEP: Readonly<Record<string, string>> = { '@build-once-spa/runtime-base-path': '^0.1.0' };
const SHAKA_DEP: Readonly<Record<string, string>> = { 'shaka-player': '^5.3.8' };
const NO_DEPS: Readonly<Record<string, string>> = {};

const RAW_SPECS: ReadonlyArray<ComponentPackageSpec> = [
  {
    id: 'core', name: '@openwebclient/core', dirName: 'core',
    description: 'EventBus, reactive signals/store, router, i18n, error manager, consent, telemetry, PWA SW generator, SSR & WCAG audit.',
    source: { type: 'domain', subdir: 'core' }, internalDeps: [], externalDeps: BOSP_RUNTIME_DEP,
    subpathExports: {
      './consent': './dist/consentManager',
      './telemetry': './dist/telemetry',
      './signals': './dist/opsSignals',
      './memory': './dist/viewportReclaimer',
      './ssr': './dist/ssrRenderer',
      './pwa': './dist/pwaManager',
      './i18n': './dist/i18n',
      './router': './dist/router/index',
      './sdui': './dist/sdui/index',
    },
  },
  {
    id: 'platform', name: '@openwebclient/platform', dirName: 'platform',
    description: '14-target DeviceContext, LRUD/Gamepad input, spatial nav, OEM hooks/TTS, Tizen/webOS/Console IAP billing & automation.',
    source: { type: 'domain', subdir: 'platform' }, internalDeps: ['@openwebclient/core'], externalDeps: BOSP_RUNTIME_DEP,
  },
  {
    id: 'backend-contract', name: '@openwebclient/backend-contract', dirName: 'backend-contract',
    description: 'Zero-dependency MediaBackendContract, HTTP retry/sanitizer, ServerRegistry & InMemory test adapter.',
    source: {
      type: 'domain-slice',
      domain: 'backend',
      files: ['contract', 'dataSanitizer', 'httpClient', 'httpRetry', 'mediaTypes', 'seedData', 'serverRegistry', 'types'],
      subdirs: ['inMemory'],
    },
    internalDeps: ['@openwebclient/core'], externalDeps: NO_DEPS,
  },
  {
    id: 'backend-jellyfin', name: '@openwebclient/backend-jellyfin', dirName: 'backend-jellyfin',
    description: 'Opt-in Jellyfin REST + WebSocket /socket backend DI adapter with QuickConnect, Live TV, SyncPlay & admin endpoints.',
    source: { type: 'domain-slice', domain: 'backend', subdirs: ['jellyfin'] },
    internalDeps: ['@openwebclient/core', '@openwebclient/backend-contract'], externalDeps: NO_DEPS,
  },
  {
    id: 'backend-ott', name: '@openwebclient/backend-ott', dirName: 'backend-ott',
    description: 'Opt-in Streaming OTT / SVOD backend DI adapter with 401 single-flight refresh, catalog & profile APIs.',
    source: { type: 'domain-slice', domain: 'backend', subdirs: ['streamingOtt'] },
    internalDeps: ['@openwebclient/core', '@openwebclient/backend-contract'], externalDeps: NO_DEPS,
  },
  {
    id: 'media-core', name: '@openwebclient/media-core', dirName: 'media-core',
    description: 'Zero-Shaka playback controller, BIF/Trickplay, subtitles, QoE beacons, stream keep-alive, plugins & watchers.',
    source: {
      type: 'domain-slice',
      domain: 'media',
      files: ['adBreakManager', 'audioQueue', 'bifParser', 'bifTypes', 'castController', 'downloadManager', 'subtitleParser', 'syncPlayController', 'types'],
      subdirs: ['playback', 'plugins', 'selectors', 'utils', 'watchers', 'jellyfin', 'network'],
    },
    internalDeps: ['@openwebclient/core', '@openwebclient/platform'], externalDeps: NO_DEPS,
  },
  {
    id: 'media-shaka', name: '@openwebclient/media-shaka', dirName: 'media-shaka',
    description: 'Opt-in Shaka MSE/EME engine, FairPlay/HDCP/offline DRM & Tizen AVPlay hardware driver.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['shaka', 'drm', 'driver'] },
    internalDeps: ['@openwebclient/core', '@openwebclient/platform', '@openwebclient/media-core'], externalDeps: SHAKA_DEP,
  },
  {
    id: 'media-ads', name: '@openwebclient/media-ads', dirName: 'media-ads',
    description: 'Opt-in VAST/VMAP/IMA/OMID/TrueX/SSAI/PAL client & server-side ad-insertion modules.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['ads'] },
    internalDeps: ['@openwebclient/core', '@openwebclient/media-core'], externalDeps: NO_DEPS,
  },
  {
    id: 'media-books', name: '@openwebclient/media-books', dirName: 'media-books',
    description: 'Opt-in zero-dependency binary CBZ/EPUB/PDF archive decoders with ZIP-slip guards.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['books'] },
    internalDeps: [], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-kit', name: '@openwebclient/ui-kit', dirName: 'ui-kit',
    description: 'BaseElement/Shadow DOM utilities, granular theme/brand engine, design tokens, 8 atomic & 8 primitive <sbc-*> Web Components.',
    source: { type: 'ui-kit', subdirs: ['theme', 'atoms', 'primitives'] },
    internalDeps: ['@openwebclient/core'], externalDeps: BOSP_RUNTIME_DEP,
    subpathExports: {
      './tokens': './dist/tokens',
      './theme': './dist/theme/index',
      './dom-utils': './dist/domUtils',
    },
  },
  {
    id: 'ui-player', name: '@openwebclient/ui-player', dirName: 'ui-player',
    description: 'Composable <sbc-video-player> shell, content-rating bug, live badge, skip button, QoS HUD & BIF preview.',
    source: { type: 'component-family', subdirs: ['video-player'] },
    internalDeps: ['@openwebclient/core', '@openwebclient/media-core', '@openwebclient/media-shaka', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-catalog', name: '@openwebclient/ui-catalog', dirName: 'ui-catalog',
    description: 'Catalog discovery rails, virtualized recycler, account/auth/server pickers & compliance/paywall flows.',
    source: { type: 'component-family', subdirs: ['discovery', 'recycler', 'account', 'flows'] },
    internalDeps: ['@openwebclient/core', '@openwebclient/platform', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-ecosystem', name: '@openwebclient/ui-ecosystem', dirName: 'ui-ecosystem',
    description: 'Opt-in streaming ecosystem Web Components with per-vertical subpaths (Live TV, SyncPlay, Music, Books, Admin).',
    source: { type: 'component-family', subdirs: ['ecosystem'] },
    internalDeps: ['@openwebclient/ui-kit', '@openwebclient/media-books'], externalDeps: NO_DEPS,
    subpathExports: {
      './live-tv': './dist/SbcLiveTvGuide',
      './music': './dist/SbcMusicHub',
      './books': './dist/SbcBookReader',
      './admin': './dist/SbcServerAdminConsole',
      './syncplay': './dist/SbcSyncPlayRoom',
    },
  },
  {
    id: 'all', name: '@openwebclient/all', dirName: 'all',
    description: 'Single convenience umbrella re-exporting all @openwebclient/* core, platform, backend, media & UI packages.',
    source: { type: 'umbrella' },
    internalDeps: [
      '@openwebclient/core', '@openwebclient/platform', '@openwebclient/backend-contract', '@openwebclient/backend-jellyfin',
      '@openwebclient/backend-ott', '@openwebclient/media-core', '@openwebclient/media-shaka', '@openwebclient/media-ads',
      '@openwebclient/media-books', '@openwebclient/ui-kit', '@openwebclient/ui-player', '@openwebclient/ui-catalog', '@openwebclient/ui-ecosystem',
    ],
    externalDeps: NO_DEPS,
  },
];

export const COMPONENT_PACKAGE_SPECS: ReadonlyArray<ComponentPackageSpec> = Object.freeze(RAW_SPECS);
