import type { ClientRouter, EventBus } from '../types.ts';

export type DeepLinkGateKind =
  | 'force-update'
  | 'session-expired'
  | 'tos'
  | 'auth'
  | 'profile'
  | 'maturity';

/** Current compliance, auth, profile, and maturity flags inspected before resuming a deep link. */
export interface DeepLinkGateStatus {
  forceUpdateRequired?: boolean;
  sessionExpired?: boolean;
  tosRequired?: boolean;
  authenticated?: boolean;
  profileSelected?: boolean;
  maturityUnlocked?: boolean;
  requiresMaturity?: boolean;
}

/** Captured deep-link destination queued until all blocking startup gates clear. */
export interface PendingDeepLink {
  targetPath: string;
  capturedAt: number;
  blockedBy: DeepLinkGateKind | null;
}

/** Stateful coordinator holding and resuming incoming deep links across startup gates. */
export interface DeepLinkCoordinator {
  capture(targetPath: string): PendingDeepLink | null;
  getPending(): PendingDeepLink | null;
  clear(): void;
  resolveNextRoute(status: DeepLinkGateStatus): {
    action: 'gate' | 'resume' | 'none';
    gate: DeepLinkGateKind | null;
    route: string | null;
  };
  applyToRouter(router: Pick<ClientRouter, 'navigate'>, status: DeepLinkGateStatus): string | null;
}

const GATE_ROUTES: Readonly<Record<DeepLinkGateKind, string>> = Object.freeze({
  'force-update': '/force-update',
  'session-expired': '/session-expired',
  tos: '/tos',
  auth: '/auth',
  profile: '/profiles',
  maturity: '/profiles?gate=maturity',
});

const NON_RESUMABLE_PREFIXES = ['/auth', '/tos', '/force-update', '/session-expired', '/error'];

function isResumablePath(targetPath: string): boolean {
  const normalized = targetPath.trim();
  if (!normalized || normalized === '/') return false;
  return !NON_RESUMABLE_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

function findBlockingGate(status: DeepLinkGateStatus): DeepLinkGateKind | null {
  if (status.forceUpdateRequired) return 'force-update';
  if (status.sessionExpired) return 'session-expired';
  if (status.tosRequired) return 'tos';

  if (status.authenticated === false) return 'auth';
  if (status.profileSelected === false) return 'profile';
  if (status.requiresMaturity && !status.maturityUnlocked) return 'maturity';

  return null;
}

/**
 * Cold-start deep-link coordinator that holds an incoming destination
 * (e.g., `/watch/ep-42?t=120`) while the user clears compliance, auth,
 * profile, or maturity gates, then resumes the exact target route.
 */
export function createDeepLinkCoordinator(
  options: { eventBus?: EventBus | null; now?: () => number } = {},
): DeepLinkCoordinator {
  const { eventBus = null, now = () => Date.now() } = options;
  let pending: PendingDeepLink | null = null;

  function capture(targetPath: string): PendingDeepLink | null {
    if (!isResumablePath(targetPath)) return null;
    pending = { targetPath, capturedAt: now(), blockedBy: null };
    eventBus?.emit('deeplink:captured', { targetPath });
    return { ...pending };
  }

  function clear(): void {
    pending = null;
  }

  function resolveNextRoute(status: DeepLinkGateStatus): {
    action: 'gate' | 'resume' | 'none';
    gate: DeepLinkGateKind | null;
    route: string | null;
  } {
    const blockingGate = findBlockingGate(status);
    if (blockingGate) {
      if (pending) pending = { ...pending, blockedBy: blockingGate };
      return { action: 'gate', gate: blockingGate, route: GATE_ROUTES[blockingGate] };
    }

    if (pending) {
      const target = pending.targetPath;
      pending = null;
      eventBus?.emit('deeplink:resumed', { targetPath: target });
      return { action: 'resume', gate: null, route: target };
    }

    return { action: 'none', gate: null, route: null };
  }

  function applyToRouter(
    router: Pick<ClientRouter, 'navigate'>,
    status: DeepLinkGateStatus,
  ): string | null {
    const decision = resolveNextRoute(status);
    if (decision.route) {
      router.navigate(decision.route);
    }
    return decision.route;
  }

  return Object.freeze({
    capture,
    getPending: () => (pending ? { ...pending } : null),
    clear,
    resolveNextRoute,
    applyToRouter,
  });
}
