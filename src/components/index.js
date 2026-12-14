import {
  SbcAuthGate,
  SbcProfileSwitcher,
  SbcSettingsPanel,
} from './account/index.js';
import {
  SbcCarousel,
  SbcContentDetails,
  SbcHero,
  SbcSearchView,
} from './discovery/index.js';
import {
  SbcAdminDashboard,
  SbcAudioMiniPlayer,
  SbcCastPicker,
  SbcDownloadsPanel,
  SbcLiveTvGuide,
  SbcSubtitlePreviewer,
  SbcSyncPlayPanel,
} from './ecosystem/index.js';
import {
  SbcErrorScreen,
  SbcPaywallPlans,
  SbcProfileManager,
  SbcSettingsRouter,
} from './flows/index.js';
import {
  SbcAppVersion,
  SbcButton,
  SbcModal,
  SbcNotificationCenter,
  SbcSideNav,
  SbcVirtualKeyboard,
} from './primitives/index.js';
import { SbcRecyclerRail, computeVirtualWindow } from './recycler/index.js';
import { SbcVideoPlayer, formatTimecode } from './video-player/index.js';

export const COMPONENT_REGISTRY = Object.freeze({
  'sbc-button': SbcButton,
  'sbc-modal': SbcModal,
  'sbc-side-nav': SbcSideNav,
  'sbc-virtual-keyboard': SbcVirtualKeyboard,
  'sbc-notification-center': SbcNotificationCenter,
  'sbc-app-version': SbcAppVersion,
  'sbc-hero': SbcHero,
  'sbc-carousel': SbcCarousel,
  'sbc-recycler-rail': SbcRecyclerRail,
  'sbc-content-details': SbcContentDetails,
  'sbc-search-view': SbcSearchView,
  'sbc-auth-gate': SbcAuthGate,
  'sbc-profile-switcher': SbcProfileSwitcher,
  'sbc-profile-manager': SbcProfileManager,
  'sbc-paywall-plans': SbcPaywallPlans,
  'sbc-settings-panel': SbcSettingsPanel,
  'sbc-settings-router': SbcSettingsRouter,
  'sbc-error-screen': SbcErrorScreen,
  'sbc-video-player': SbcVideoPlayer,
  'sbc-live-tv-guide': SbcLiveTvGuide,
  'sbc-syncplay-panel': SbcSyncPlayPanel,
  'sbc-audio-mini-player': SbcAudioMiniPlayer,
  'sbc-downloads-panel': SbcDownloadsPanel,
  'sbc-cast-picker': SbcCastPicker,
  'sbc-subtitle-previewer': SbcSubtitlePreviewer,
  'sbc-admin-dashboard': SbcAdminDashboard,
});

export function registerAllComponents(
  registry = typeof customElements !== 'undefined' ? customElements : null,
) {
  const registered = [];
  if (!registry || typeof registry.define !== 'function') {
    return registered;
  }
  for (const [tag, ctor] of Object.entries(COMPONENT_REGISTRY)) {
    if (!registry.get(tag)) {
      registry.define(tag, ctor);
      registered.push(tag);
    }
  }
  return registered;
}

export {
  SbcAdminDashboard,
  SbcAppVersion,
  SbcAudioMiniPlayer,
  SbcAuthGate,
  SbcButton,
  SbcCarousel,
  SbcCastPicker,
  SbcContentDetails,
  SbcDownloadsPanel,
  SbcErrorScreen,
  SbcHero,
  SbcLiveTvGuide,
  SbcModal,
  SbcNotificationCenter,
  SbcPaywallPlans,
  SbcProfileManager,
  SbcProfileSwitcher,
  SbcRecyclerRail,
  SbcSearchView,
  SbcSettingsPanel,
  SbcSettingsRouter,
  SbcSideNav,
  SbcSubtitlePreviewer,
  SbcSyncPlayPanel,
  SbcVideoPlayer,
  SbcVirtualKeyboard,
  computeVirtualWindow,
  formatTimecode,
};
