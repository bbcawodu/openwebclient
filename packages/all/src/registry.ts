import * as Account from '@openwebclient/ui-catalog/account/index';
import * as Atoms from '@openwebclient/ui-kit/atoms/index';
import * as Components from '@openwebclient/ui-kit/components/index';
import * as Discovery from '@openwebclient/ui-catalog/discovery/index';
import * as Ecosystem from '@openwebclient/ui-ecosystem';
import * as Flows from '@openwebclient/ui-catalog/flows/index';
import * as Primitives from '@openwebclient/ui-kit/primitives/index';
import * as Recycler from '@openwebclient/ui-catalog/recycler/index';
import * as Player from '@openwebclient/ui-player';

/** Complete tag-name to Custom Element class map for all `sbc-*` components. */
export const COMPONENT_REGISTRY = Object.freeze({
  'sbc-badge': Atoms.SbcBadge,
  'sbc-progress-bar': Atoms.SbcProgressBar,
  'sbc-spinner': Atoms.SbcSpinner,
  'sbc-empty-state': Atoms.SbcEmptyState,
  'sbc-qr-code': Atoms.SbcQrCode,
  'sbc-slider': Atoms.SbcSlider,
  'sbc-media-card': Atoms.SbcMediaCard,
  'sbc-pagination-bar': Atoms.SbcPaginationBar,
  'sbc-confirm-dialog': Atoms.SbcConfirmDialog,
  'sbc-button': Primitives.SbcButton,
  'sbc-cold-start-banner': Primitives.SbcColdStartBanner,
  'sbc-before-after-card': Primitives.SbcBeforeAfterCard,
  'sbc-audit-trace-panel': Primitives.SbcAuditTracePanel,
  'sbc-modal': Primitives.SbcModal,
  'sbc-side-nav': Primitives.SbcSideNav,
  'sbc-virtual-keyboard': Primitives.SbcVirtualKeyboard,
  'sbc-notification-center': Primitives.SbcNotificationCenter,
  'sbc-app-version': Primitives.SbcAppVersion,
  'sbc-responsive-image': Primitives.SbcResponsiveImage,
  'sbc-devtools-overlay': Primitives.SbcDevToolsOverlay,
  'sbc-layout-inspector': Components.SbcLayoutInspector,
  'sbc-hero': Discovery.SbcHero,
  'sbc-carousel': Discovery.SbcCarousel,
  'sbc-catalog-filter-bar': Discovery.SbcCatalogFilterBar,
  'sbc-custom-lists': Discovery.SbcCustomLists,
  'sbc-release-calendar': Discovery.SbcReleaseCalendar,
  'sbc-trailer-preview': Discovery.SbcTrailerPreview,
  'sbc-recycler-rail': Recycler.SbcRecyclerRail,
  'sbc-content-details': Discovery.SbcContentDetails,
  'sbc-search-view': Discovery.SbcSearchView,
  'sbc-sdui-page': Discovery.SbcSduiPage,
  'sbc-auth-gate': Account.SbcAuthGate,
  'sbc-avatar-picker': Account.SbcAvatarPicker,
  'sbc-backdrop-picker': Account.SbcBackdropPicker,
  'sbc-profile-switcher': Account.SbcProfileSwitcher,
  'sbc-profile-manager': Flows.SbcProfileManager,
  'sbc-profile-customization': Account.SbcProfileCustomization,
  'sbc-server-switcher': Account.SbcServerSwitcher,
  'sbc-metadata-editor': Account.SbcMetadataEditor,
  'sbc-paywall-plans': Flows.SbcPaywallPlans,
  'sbc-settings-panel': Account.SbcSettingsPanel,
  'sbc-settings-router': Flows.SbcSettingsRouter,
  'sbc-compliance-gate': Flows.SbcComplianceGate,
  'sbc-account-migration': Flows.SbcAccountMigration,
  'sbc-onboarding-splash': Flows.SbcOnboardingSplash,
  'sbc-end-slate': Flows.SbcEndSlate,
  'sbc-error-screen': Flows.SbcErrorScreen,
  'sbc-video-player': Player.SbcVideoPlayer,
  'sbc-source-launcher': Player.SbcSourceLauncher,
  'sbc-content-rating-bug': Player.SbcContentRatingBug,
  'sbc-live-badge': Player.SbcLiveBadge,
  'sbc-skip-button': Player.SbcSkipButton,
  'sbc-qos-hud': Player.SbcQosHud,
  'sbc-live-countdown': Ecosystem.SbcLiveCountdown,
  'sbc-live-tv-guide': Ecosystem.SbcLiveTvGuide,
  'sbc-syncplay-panel': Ecosystem.SbcSyncPlayPanel,
  'sbc-audio-mini-player': Ecosystem.SbcAudioMiniPlayer,
  'sbc-downloads-panel': Ecosystem.SbcDownloadsPanel,
  'sbc-cast-picker': Ecosystem.SbcCastPicker,
  'sbc-community-panel': Ecosystem.SbcCommunityPanel,
  'sbc-subtitle-previewer': Ecosystem.SbcSubtitlePreviewer,
  'sbc-admin-dashboard': Ecosystem.SbcAdminDashboard,
  'sbc-server-admin-console': Ecosystem.SbcServerAdminConsole,
  'sbc-setup-wizard': Ecosystem.SbcSetupWizard,
  'sbc-book-reader': Ecosystem.SbcBookReader,
  'sbc-photo-viewer': Ecosystem.SbcPhotoViewer,
  'sbc-music-hub': Ecosystem.SbcMusicHub,
});

/** Structural subset of `CustomElementRegistry` supporting SSR-safe registration. */
export interface CustomElementsRegistryLike {
  get(name: string): CustomElementConstructor | undefined;
  define(name: string, constructor: CustomElementConstructor): void;
}

export function registerAllComponents(
  registry: CustomElementsRegistryLike | null =
    typeof customElements !== 'undefined' ? customElements : null,
): string[] {
  if (!registry || typeof registry.define !== 'function') {
    return [];
  }

  const registered: string[] = [];
  for (const [tag, ctor] of Object.entries(COMPONENT_REGISTRY)) {
    if (!registry.get(tag)) {
      registry.define(tag, ctor as unknown as CustomElementConstructor);
      registered.push(tag);
    }
  }

  return registered;
}
