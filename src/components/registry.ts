import {
  SbcAuthGate,
  SbcProfileCustomization,
  SbcProfileSwitcher,
  SbcSettingsPanel,
} from './account/index.ts';
import {
  SbcCarousel,
  SbcContentDetails,
  SbcHero,
  SbcSearchView,
} from './discovery/index.ts';
import {
  SbcAdminDashboard,
  SbcAudioMiniPlayer,
  SbcCastPicker,
  SbcDownloadsPanel,
  SbcLiveCountdown,
  SbcLiveTvGuide,
  SbcSubtitlePreviewer,
  SbcSyncPlayPanel,
} from './ecosystem/index.ts';
import {
  SbcComplianceGate,
  SbcEndSlate,
  SbcErrorScreen,
  SbcOnboardingSplash,
  SbcPaywallPlans,
  SbcProfileManager,
  SbcSettingsRouter,
} from './flows/index.ts';
import {
  SbcAppVersion,
  SbcButton,
  SbcDevToolsOverlay,
  SbcModal,
  SbcNotificationCenter,
  SbcResponsiveImage,
  SbcSideNav,
  SbcVirtualKeyboard,
} from './primitives/index.ts';
import { SbcRecyclerRail } from './recycler/index.ts';
import { SbcVideoPlayer } from './video-player/index.ts';

export const COMPONENT_REGISTRY = Object.freeze({
  'sbc-button': SbcButton,
  'sbc-modal': SbcModal,
  'sbc-side-nav': SbcSideNav,
  'sbc-virtual-keyboard': SbcVirtualKeyboard,
  'sbc-notification-center': SbcNotificationCenter,
  'sbc-app-version': SbcAppVersion,
  'sbc-responsive-image': SbcResponsiveImage,
  'sbc-devtools-overlay': SbcDevToolsOverlay,
  'sbc-hero': SbcHero,
  'sbc-carousel': SbcCarousel,
  'sbc-recycler-rail': SbcRecyclerRail,
  'sbc-content-details': SbcContentDetails,
  'sbc-search-view': SbcSearchView,
  'sbc-auth-gate': SbcAuthGate,
  'sbc-profile-switcher': SbcProfileSwitcher,
  'sbc-profile-manager': SbcProfileManager,
  'sbc-profile-customization': SbcProfileCustomization,
  'sbc-paywall-plans': SbcPaywallPlans,
  'sbc-settings-panel': SbcSettingsPanel,
  'sbc-settings-router': SbcSettingsRouter,
  'sbc-compliance-gate': SbcComplianceGate,
  'sbc-onboarding-splash': SbcOnboardingSplash,
  'sbc-end-slate': SbcEndSlate,
  'sbc-error-screen': SbcErrorScreen,
  'sbc-video-player': SbcVideoPlayer,
  'sbc-live-countdown': SbcLiveCountdown,
  'sbc-live-tv-guide': SbcLiveTvGuide,
  'sbc-syncplay-panel': SbcSyncPlayPanel,
  'sbc-audio-mini-player': SbcAudioMiniPlayer,
  'sbc-downloads-panel': SbcDownloadsPanel,
  'sbc-cast-picker': SbcCastPicker,
  'sbc-subtitle-previewer': SbcSubtitlePreviewer,
  'sbc-admin-dashboard': SbcAdminDashboard,
});

export interface CustomElementsRegistryLike {
  get(name: string): CustomElementConstructor | undefined;
  define(name: string, constructor: CustomElementConstructor): void;
}

export function registerAllComponents(
  registry: CustomElementsRegistryLike | null =
    typeof customElements !== 'undefined' ? customElements : null,
): string[] {
  const registered: string[] = [];
  if (!registry || typeof registry.define !== 'function') {
    return registered;
  }
  for (const [tag, ctor] of Object.entries(COMPONENT_REGISTRY)) {
    if (!registry.get(tag)) {
      registry.define(tag, ctor as unknown as CustomElementConstructor);
      registered.push(tag);
    }
  }
  return registered;
}
