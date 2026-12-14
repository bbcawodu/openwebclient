export {
  COMPONENT_REGISTRY,
  registerAllComponents,
  type CustomElementsRegistryLike,
} from './registry.ts';
export {
  PROFILE_AVATARS,
  PROFILE_BACKDROPS,
  SbcAuthGate,
  SbcProfileCustomization,
  SbcProfileSwitcher,
  SbcSettingsPanel,
  computeProfileDowngradePlan,
  type ProfileAvatarAsset,
  type ProfileBackdropAsset,
  type ProfileCustomizationConfig,
  type ProfileDowngradeSummary,
} from './account/index.ts';
export {
  SbcCarousel,
  SbcContentDetails,
  SbcHero,
  SbcSearchView,
  type CarouselCardItem,
  type ContentDetailsItem,
  type HeroItemLike,
  type SearchResultItem,
} from './discovery/index.ts';
export {
  SbcAdminDashboard,
  SbcAudioMiniPlayer,
  SbcCastPicker,
  SbcDownloadsPanel,
  SbcLiveCountdown,
  SbcLiveTvGuide,
  SbcSubtitlePreviewer,
  SbcSyncPlayPanel,
  computeLiveEventStatus,
  type CastPickerState,
  type LiveChannelLike,
  type LiveEventInfo,
  type LiveProgramLike,
  type LiveTimerLike,
  type SyncPlayPanelState,
} from './ecosystem/index.ts';
export {
  SbcComplianceGate,
  SbcEndSlate,
  SbcErrorScreen,
  SbcOnboardingSplash,
  SbcPaywallPlans,
  SbcProfileManager,
  SbcSettingsRouter,
  type ComplianceGateConfig,
  type EndSlateConfig,
  type EndSlateItem,
  type ErrorScreenInfo,
  type OnboardingStep,
  type SubscriptionPlan,
} from './flows/index.ts';
export {
  SbcAppVersion,
  SbcButton,
  SbcModal,
  SbcNotificationCenter,
  SbcSideNav,
  SbcVirtualKeyboard,
  type NotificationItem,
  type SideNavItem,
} from './primitives/index.ts';
export { SbcRecyclerRail, computeVirtualWindow } from './recycler/index.ts';
export { SbcVideoPlayer, createBifThumbPreview, formatTimecode } from './video-player/index.ts';
