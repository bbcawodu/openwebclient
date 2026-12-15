export type PackageSourceKind =
  | { type: 'domain'; subdir: 'core' | 'platform' | 'backend' | 'media' }
  | { type: 'dom-utils' }
  | { type: 'component-family'; subdirs: ReadonlyArray<string> }
  | { type: 'components-barrel' }
  | { type: 'umbrella' };

/** Publishable `@openclient/*` package descriptor defining source layout and dependency graph. */
export interface ComponentPackageSpec {
  readonly id: string;
  readonly name: string;
  readonly dirName: string;
  readonly description: string;
  readonly source: PackageSourceKind;
  readonly internalDeps: ReadonlyArray<string>;
  readonly externalDeps: Readonly<Record<string, string>>;
}

export const COMPONENT_PACKAGE_SCOPE = '@openclient';

const BOSP_RUNTIME_DEP: Readonly<Record<string, string>> = { '@build-once-spa/runtime-base-path': '^0.1.0' };
const SHAKA_DEP: Readonly<Record<string, string>> = { 'shaka-player': '^5.3.8' };
const NO_DEPS: Readonly<Record<string, string>> = {};

const RAW_SPECS: ReadonlyArray<ComponentPackageSpec> = [
  {
    id: 'core', name: '@openclient/sbc-core', dirName: 'sbc-core',
    description: 'EventBus, reactive signals/store, i18n, router, compliance, TCF/OneTrust consent, vendor sinks, PWA SW generator, SSR, WCAG audit & themes.',
    source: { type: 'domain', subdir: 'core' }, internalDeps: [], externalDeps: BOSP_RUNTIME_DEP,
  },
  {
    id: 'platform', name: '@openclient/sbc-platform', dirName: 'sbc-platform',
    description: '14-target DeviceContext, LRUD/Gamepad input, spatial nav, OEM hooks/TTS, Tizen/webOS/Console IAP billing drivers & automation.',
    source: { type: 'domain', subdir: 'platform' }, internalDeps: ['@openclient/sbc-core'], externalDeps: BOSP_RUNTIME_DEP,
  },
  {
    id: 'backend', name: '@openclient/sbc-backend', dirName: 'sbc-backend',
    description: 'MediaBackendContract DI adapters (OTT, Jellyfin REST + WebSocket /socket, InMemory) with 401 refresh & retry.',
    source: { type: 'domain', subdir: 'backend' }, internalDeps: ['@openclient/sbc-core'], externalDeps: NO_DEPS,
  },
  {
    id: 'media', name: '@openclient/sbc-media', dirName: 'sbc-media',
    description: 'Shaka MSE/EME, FairPlay/HDCP/offline DRM, Tizen AVPlay, VAST/VMAP/IMA/OMID/TrueX/SSAI/PAL, BIF/Trickplay, DeviceProfile, libass & QoE.',
    source: { type: 'domain', subdir: 'media' }, internalDeps: ['@openclient/sbc-core', '@openclient/sbc-platform'], externalDeps: SHAKA_DEP,
  },
  {
    id: 'dom-utils', name: '@openclient/sbc-dom-utils', dirName: 'sbc-dom-utils',
    description: 'Zero-framework BaseElement, Shadow DOM helper, CustomEvent emitter & HTML escaping.',
    source: { type: 'dom-utils' }, internalDeps: [], externalDeps: NO_DEPS,
  },
  {
    id: 'atoms', name: '@openclient/sbc-atoms', dirName: 'sbc-atoms',
    description: '8 atomic Web Components: badge, progress-bar, spinner, empty-state, qr-code, media-card, pagination-bar, confirm-dialog.',
    source: { type: 'component-family', subdirs: ['atoms'] }, internalDeps: ['@openclient/sbc-core', '@openclient/sbc-dom-utils'], externalDeps: NO_DEPS,
  },
  {
    id: 'primitives', name: '@openclient/sbc-primitives', dirName: 'sbc-primitives',
    description: '8 primitive UI Web Components: button, modal, side-nav, virtual-keyboard, notifications, app-version, responsive-image, devtools.',
    source: { type: 'component-family', subdirs: ['primitives'] }, internalDeps: ['@openclient/sbc-core', '@openclient/sbc-dom-utils'], externalDeps: BOSP_RUNTIME_DEP,
  },
  {
    id: 'discovery', name: '@openclient/sbc-discovery', dirName: 'sbc-discovery',
    description: 'Catalog discovery Web Components: hero, carousel, filter-bar, release-calendar, custom-lists, trailer-preview, content-details, search & recycler-rail.',
    source: { type: 'component-family', subdirs: ['discovery', 'recycler'] }, internalDeps: ['@openclient/sbc-dom-utils'], externalDeps: NO_DEPS,
  },
  {
    id: 'account', name: '@openclient/sbc-account', dirName: 'sbc-account',
    description: 'Account, server & metadata Web Components: auth-gate, avatar/backdrop pickers, profiles, server-switcher, metadata-editor & settings.',
    source: { type: 'component-family', subdirs: ['account'] }, internalDeps: ['@openclient/sbc-core', '@openclient/sbc-dom-utils', '@openclient/sbc-atoms'], externalDeps: NO_DEPS,
  },
  {
    id: 'flows', name: '@openclient/sbc-flows', dirName: 'sbc-flows',
    description: 'Lifecycle & billing flow Web Components: compliance-gate, account-migration/SSO, onboarding, paywall, profile-manager, settings-router, error & end-slate.',
    source: { type: 'component-family', subdirs: ['flows'] }, internalDeps: ['@openclient/sbc-core', '@openclient/sbc-platform', '@openclient/sbc-dom-utils', '@openclient/sbc-atoms'], externalDeps: NO_DEPS,
  },
  {
    id: 'player', name: '@openclient/sbc-player', dirName: 'sbc-player',
    description: 'Composable player Web Components: video-player, content-rating-bug, live-badge, skip-button, qos-hud & BIF thumb preview.',
    source: { type: 'component-family', subdirs: ['video-player'] }, internalDeps: ['@openclient/sbc-core', '@openclient/sbc-media', '@openclient/sbc-dom-utils'], externalDeps: NO_DEPS,
  },
  {
    id: 'ecosystem', name: '@openclient/sbc-ecosystem', dirName: 'sbc-ecosystem',
    description: 'Streaming ecosystem Web Components: live-tv, syncplay, music-hub, book-reader, photo-viewer, downloads, cast, subtitles, admin-console & setup-wizard.',
    source: { type: 'component-family', subdirs: ['ecosystem'] }, internalDeps: ['@openclient/sbc-dom-utils'], externalDeps: NO_DEPS,
  },
  {
    id: 'components', name: '@openclient/sbc-components', dirName: 'sbc-components',
    description: 'Aggregated registry and barrel re-exporting all 60 @openclient Web Components across all 7 component-family packages.',
    source: { type: 'components-barrel' },
    internalDeps: ['@openclient/sbc-atoms', '@openclient/sbc-primitives', '@openclient/sbc-discovery', '@openclient/sbc-account', '@openclient/sbc-flows', '@openclient/sbc-player', '@openclient/sbc-ecosystem'],
    externalDeps: NO_DEPS,
  },
  {
    id: 'umbrella', name: '@openclient/shared-browser-client-components', dirName: 'shared-browser-client-components',
    description: 'Full umbrella package re-exporting all @openclient/sbc-* core, platform, backend, media & component packages.',
    source: { type: 'umbrella' },
    internalDeps: ['@openclient/sbc-core', '@openclient/sbc-platform', '@openclient/sbc-backend', '@openclient/sbc-media', '@openclient/sbc-components'],
    externalDeps: NO_DEPS,
  },
];

export const COMPONENT_PACKAGE_SPECS: ReadonlyArray<ComponentPackageSpec> =
  Object.freeze(RAW_SPECS);
