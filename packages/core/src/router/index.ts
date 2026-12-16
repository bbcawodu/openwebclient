export { createClientRouter, type CreateClientRouterOptions } from './createClientRouter.ts';
export { matchRoutePattern, parseQuery, type RouteMatchResult } from './routeMatcher.ts';
export {
  createDeepLinkCoordinator,
  type DeepLinkCoordinator,
  type DeepLinkGateKind,
  type DeepLinkGateStatus,
  type PendingDeepLink,
} from './deepLinkCoordinator.ts';
export {
  createPageStateSaver,
  type PageStateInput,
  type PageStateSaver,
  type SavedPageState,
} from './pageStateSaver.ts';
