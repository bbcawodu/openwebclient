import {
  isPackagedAppRuntime,
  resolveAppRedirectUrl,
  resolveBasePath,
  resolveStaticAssetUrl,
  stripBasePath,
  toPublicPath,
} from '@build-once-spa/runtime-base-path';

/**
 * Framework-agnostic SPA router that delegates 100% of runtime base-path resolution,
 * subpath stripping, static asset prefixing, and packaged `file://` hash fallback
 * directly to `@build-once-spa/runtime-base-path` (zero re-implementation).
 */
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

  function parseQuery(search) {
    const out = {};
    if (!search) return out;
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    for (const [k, v] of params.entries()) {
      out[k] = v;
    }
    return out;
  }

  function matchRoute(appPath) {
    const normalized = appPath.startsWith('/') ? appPath : `/${appPath}`;
    const clean = normalized.length > 1 ? normalized.replace(/\/+$/, '') : '/';
    const segments = clean === '/' ? [] : clean.slice(1).split('/');

    for (const route of routes) {
      const pattern = route.path === '/' ? '/' : route.path.replace(/\/+$/, '');
      const patternSegs = pattern === '/' ? [] : pattern.slice(1).split('/');
      if (pattern === '*') {
        return { matched: route, params: { wildcard: clean } };
      }
      if (patternSegs.length !== segments.length) continue;

      const params = {};
      let ok = true;
      for (let i = 0; i < patternSegs.length; i += 1) {
        if (patternSegs[i].startsWith(':')) {
          params[patternSegs[i].slice(1)] = decodeURIComponent(segments[i]);
        } else if (patternSegs[i] !== segments[i]) {
          ok = false;
          break;
        }
      }
      if (ok) return { matched: route, params };
    }
    return { matched: null, params: {} };
  }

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
    const { matched, params } = matchRoute(path);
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
        if (replace) {
          win.history.replaceState({}, '', browserHref);
        } else {
          win.history.pushState({}, '', browserHref);
        }
      }
    }

    const { matched, params } = matchRoute(appPath);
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
    resolveAsset: (assetPath) => resolveStaticAssetUrl(assetPath, basePathOptions),
    resolveHref: (appPath) => resolveAppRedirectUrl(appPath, basePathOptions),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  });
}
