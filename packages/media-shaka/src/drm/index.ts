export { DRM_KEY_SYSTEMS, detectClockSkewMs, type DrmFetchLike, type DrmKeySessionLike } from './licenseExchange.ts';
export { createDrmController, type DrmNavigatorLike } from './createDrmController.ts';
export {
  createFairPlayController,
  createOfflineLicenseManager,
  extractFairPlayContentId,
  resolveHdcpResolutionCap,
  type FairPlayController,
  type FairPlayFetchLike,
  type HdcpResolutionCap,
  type HdcpVersion,
  type OfflineLicenseManager,
  type OfflineLicenseRecord,
} from './fairPlayController.ts';
