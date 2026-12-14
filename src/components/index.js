import {
  SbcAppVersion,
  SbcButton,
  SbcModal,
  SbcNotificationCenter,
  SbcSideNav,
  SbcVirtualKeyboard,
} from './primitives.js';
import {
  SbcCarousel,
  SbcContentDetails,
  SbcHero,
  SbcSearchView,
} from './discovery.js';
import {
  SbcAuthGate,
  SbcProfileSwitcher,
  SbcSettingsPanel,
} from './account.js';
import { SbcVideoPlayer } from './player.js';
import {
  SbcAdminDashboard,
  SbcAudioMiniPlayer,
  SbcCastPicker,
  SbcDownloadsPanel,
  SbcLiveTvGuide,
  SbcSubtitlePreviewer,
  SbcSyncPlayPanel,
} from './ecosystem.js';

export const COMPONENT_REGISTRY = Object.freeze({
  'sbc-button': SbcButton,
  'sbc-modal': SbcModal,
  'sbc-side-nav': SbcSideNav,
  'sbc-virtual-keyboard': SbcVirtualKeyboard,
  'sbc-notification-center': SbcNotificationCenter,
  'sbc-app-version': SbcAppVersion,
  'sbc-hero': SbcHero,
  'sbc-carousel': SbcCarousel,
  'sbc-content-details': SbcContentDetails,
  'sbc-search-view': SbcSearchView,
  'sbc-auth-gate': SbcAuthGate,
  'sbc-profile-switcher': SbcProfileSwitcher,
  'sbc-settings-panel': SbcSettingsPanel,
  'sbc-video-player': SbcVideoPlayer,
  'sbc-live-tv-guide': SbcLiveTvGuide,
  'sbc-syncplay-panel': SbcSyncPlayPanel,
  'sbc-audio-mini-player': SbcAudioMiniPlayer,
  'sbc-downloads-panel': SbcDownloadsPanel,
  'sbc-cast-picker': SbcCastPicker,
  'sbc-subtitle-previewer': SbcSubtitlePreviewer,
  'sbc-admin-dashboard': SbcAdminDashboard,
});

export function registerAllComponents(registry = typeof customElements !== 'undefined' ? customElements : null) {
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
  SbcHero,
  SbcLiveTvGuide,
  SbcModal,
  SbcNotificationCenter,
  SbcProfileSwitcher,
  SbcSearchView,
  SbcSettingsPanel,
  SbcSideNav,
  SbcSubtitlePreviewer,
  SbcSyncPlayPanel,
  SbcVideoPlayer,
  SbcVirtualKeyboard,
};
