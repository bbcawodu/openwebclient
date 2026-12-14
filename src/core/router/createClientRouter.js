import {
  isPackagedAppRuntime,
  resolveAppRedirectUrl,
  resolveBasePath,
  resolveStaticAssetUrl,
  stripBasePath,
  toPublicPath,
} from '@build-once-spa/runtime-base-path';
import { matchRoutePattern, parseQuery } from './routeMatcher.js';

export function createClientRouter({
  routes = [],
  eventBus = null,
  runtimeGlobal,
  mountPatterns,
} = {}) {
  const basePathOptions = { runtimeGlobal, mountPatterns };
  const basePath = resolveBasePath(basePathOptions);
  const packaged = isPackagedAppRuntime({ runtimeGlobal });
  const publicPath = toPublicPath(basePath, { runtimeGlobal });

  let current = { path: '/', params: {}, query: {}, matched: null };
  const listeners = new Set();

  function readLocationRoute() {
    const win = runtimeGlobal ?? (typeof window !== 'undefined' ? window : null);
    const loc = win?.location;
    if (!loc) return { path: '/', query: {} };

    if (packaged) {
      const rawHash = (loc.hash || '#/').replace(/^#/, '') || '/';
      const [hPath, hSearch = ''] = rawHash.split('?');
      return { path: hPath || '/', query: parseQuery(hSearch) };
    }

    const stripped = stripBasePath(loc.pathname || '/', basePath);
    return { path: stripped, query: parseQuery(loc.search || '') };
  }

  function notify(nextState) {
    current = nextState;
    for (const listener of listeners) {
      listener(current);
    }
    if (eventBus) {
      eventBus.emit('router:change', current);
    }
    return current;
  }

  function resolveCurrent() {
    const { path, query } = readLocationRoute();
    const { matched, params } = matchRoutePattern(routes, path);
    return notify({ path, params, query, matched });
  }

  function navigate(targetAppPath, { replace = false } = {}) {
    const [rawPath, rawSearch = ''] = String(targetAppPath || '/').split('?');
    const appPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    const fullAppTarget = rawSearch ? `${appPath}?${rawSearch}` : appPath;
    const browserHref = resolveAppRedirectUrl(fullAppTarget, basePathOptions);

    const win = runtimeGlobal ?? (typeof window !== 'undefined' ? window : null);
    if (win) {
      if (packaged && win.location) {
        win.location.hash = browserHref;
      } else if (win.history && typeof win.history.pushState === 'function') {
        if (replace) win.history.replaceState({}, '', browserHref);
        else win.history.pushState({}, '', browserHref);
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

  function start() {
    const win = runtimeGlobal ?? (typeof window !== 'undefined' ? window : null);
    const onChange = () => resolveCurrent();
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
    resolveAsset: (assetPath) =>
      resolveStaticAssetUrl(assetPath, basePathOptions),
    resolveHref: (appPath) => resolveAppRedirectUrl(appPath, basePathOptions),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  });
}
