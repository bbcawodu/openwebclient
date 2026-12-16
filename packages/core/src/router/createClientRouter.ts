import {
  isPackagedAppRuntime,
  resolveAppRedirectUrl,
  resolveBasePath,
  resolveStaticAssetUrl,
  stripBasePath,
  toPublicPath,
  type ResolveBasePathOptions,
} from '@build-once-spa/runtime-base-path';
import type { ClientRouter, EventBus, RouteDefinition, RouteState } from '../types.ts';
import { matchRoutePattern, parseQuery } from './routeMatcher.ts';

interface RuntimeWindowLike {
  location?: {
    pathname?: string;
    search?: string;
    hash?: string;
    protocol?: string;
    href?: string;
    origin?: string;
  };
  history?: {
    pushState?(data: unknown, unused: string, url?: string | URL | null): void;
    replaceState?(data: unknown, unused: string, url?: string | URL | null): void;
  };
  addEventListener?(type: string, listener: () => void): void;
  removeEventListener?(type: string, listener: () => void): void;
}

/** Route table, EventBus, and runtime base-path options for `createClientRouter`. */
export interface CreateClientRouterOptions {
  routes?: ReadonlyArray<RouteDefinition>;
  eventBus?: EventBus | null;
  runtimeGlobal?: ResolveBasePathOptions['runtimeGlobal'] & RuntimeWindowLike;
  mountPatterns?: ResolveBasePathOptions['mountPatterns'];
}

export function createClientRouter({
  routes = [],
  eventBus = null,
  runtimeGlobal,
  mountPatterns,
}: CreateClientRouterOptions = {}): ClientRouter {
  const basePathOptions: ResolveBasePathOptions = { runtimeGlobal, mountPatterns };
  const basePath = resolveBasePath(basePathOptions);
  const packaged = isPackagedAppRuntime({ runtimeGlobal });
  const publicPath = toPublicPath(basePath, { packagedApp: packaged });

  let current: RouteState = { path: '/', params: {}, query: {}, matched: null };
  const listeners = new Set<(state: RouteState) => void>();

  function getWin(): RuntimeWindowLike | null {
    return (runtimeGlobal ?? (typeof window !== 'undefined' ? window : null)) as RuntimeWindowLike | null;
  }

  function readLocationRoute(): { path: string; query: Record<string, string> } {
    const loc = getWin()?.location;
    if (!loc) return { path: '/', query: {} };

    if (packaged) {
      const rawHash = (loc.hash || '#/').replace(/^#/, '') || '/';
      const [hPath = '/', hSearch = ''] = rawHash.split('?');
      return { path: hPath || '/', query: parseQuery(hSearch) };
    }

    const stripped = stripBasePath(loc.pathname || '/', basePath);
    return { path: stripped, query: parseQuery(loc.search || '') };
  }

  function notify(nextState: RouteState): RouteState {
    current = nextState;
    for (const listener of listeners) {
      listener(current);
    }
    if (eventBus) {
      eventBus.emit('router:change', current);
    }
    return current;
  }

  function resolveCurrent(): RouteState {
    const { path, query } = readLocationRoute();
    const { matched, params } = matchRoutePattern(routes, path);
    return notify({ path, params, query, matched });
  }

  function navigate(targetAppPath: string, { replace = false } = {}): RouteState {
    const [rawPath = '/', rawSearch = ''] = String(targetAppPath || '/').split('?');
    const appPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    const fullAppTarget = rawSearch ? `${appPath}?${rawSearch}` : appPath;
    const browserHref = resolveAppRedirectUrl(fullAppTarget, basePathOptions);

    const win = getWin();
    if (win) {
      if (packaged && win.location) {
        win.location.hash = browserHref;
      } else if (win.history && typeof win.history.pushState === 'function') {
        if (replace && typeof win.history.replaceState === 'function') {
          win.history.replaceState({}, '', browserHref);
        } else {
          win.history.pushState({}, '', browserHref);
        }
      }
    }

    const { matched, params } = matchRoutePattern(routes, appPath);
    return notify({
      path: appPath,
      params,
      query: parseQuery(rawSearch),
      matched,
      href: browserHref,
    });
  }

  function start(): () => void {
    const win = getWin();
    const onChange = (): void => {
      resolveCurrent();
    };

    if (win && typeof win.addEventListener === 'function') {
      win.addEventListener(packaged ? 'hashchange' : 'popstate', onChange);
    }
    resolveCurrent();

    return () => {
      if (win && typeof win.removeEventListener === 'function') {
        win.removeEventListener(packaged ? 'hashchange' : 'popstate', onChange);
      }
    };
  }

  return Object.freeze({
    basePath,
    publicPath,
    packaged,
    getCurrent: () => current,
    navigate,
    resolveCurrent,
    start,
    resolveAsset: (assetPath: string) => resolveStaticAssetUrl(assetPath, basePathOptions),
    resolveHref: (appPath: string) => resolveAppRedirectUrl(appPath, basePathOptions),
    subscribe(listener: (state: RouteState) => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  });
}
