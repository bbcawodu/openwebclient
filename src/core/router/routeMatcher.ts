import type { RouteDefinition } from '../types.ts';

export function parseQuery(search: string | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!search) return out;
  const params = new URLSearchParams(
    search.startsWith('?') ? search.slice(1) : search,
  );
  for (const [k, v] of params.entries()) {
    out[k] = v;
  }
  return out;
}

/** Result of matching a route path against `RouteDefinition[]`, including decoded `:param` values. */
export interface RouteMatchResult {
  matched: RouteDefinition | null;
  params: Record<string, string>;
}

export function matchRoutePattern(
  routes: ReadonlyArray<RouteDefinition>,
  appPath: string,
): RouteMatchResult {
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

    const params: Record<string, string> = {};
    let ok = true;

    for (let i = 0; i < patternSegs.length; i += 1) {
      const pSeg = patternSegs[i];
      const uSeg = segments[i];
      if (pSeg === undefined || uSeg === undefined) {
        ok = false;
        break;
      }

      if (pSeg.startsWith(':')) {
        params[pSeg.slice(1)] = decodeURIComponent(uSeg);
      } else if (pSeg !== uSeg) {
        ok = false;
        break;
      }
    }

    if (ok) return { matched: route, params };
  }
  return { matched: null, params: {} };
}
