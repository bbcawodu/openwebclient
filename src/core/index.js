export { createEventBus } from './eventBus.js';
export { mockFactory } from './mockFactory.js';
export { createPluginRegistry } from './pluginRegistry.js';
export {
  BUILT_IN_REDUCERS,
  createComputed,
  createDefaultClientState,
  createReactiveStore,
  createSignal,
} from './store/index.js';
export { createClientRouter } from './router/index.js';
export { createI18n } from './i18n.js';
export { DEFAULT_LOCALES } from './locales.js';
export { generateQrMatrix, renderQrSvg } from './qrSvg.js';
export {
  AppErrorCodes,
  BusinessRestrictionErrorCodes,
  ClientError,
  ERROR_CATEGORIES,
  ErrorCategories,
  ErrorCodesService,
  ErrorPrefixes,
  ROUTE_CATEGORIES,
  createBusinessRestrictionError,
  createErrorManager,
  getRouteErrorPrefix,
  isBusinessRestrictionCode,
} from './errorManager/index.js';
export { createFeatureFlags } from './featureFlags.js';
export {
  createAccessibilityAnnouncer,
  createTelemetryPipeline,
} from './analytics.js';
export { createAppAnalyticsPlugin } from './createAppAnalyticsPlugin.js';
