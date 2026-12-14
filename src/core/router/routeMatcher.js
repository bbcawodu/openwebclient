export function parseQuery(search) {
  const out = {};
  if (!search) return out;
  const params = new URLSearchParams(
    search.startsWith('?') ? search.slice(1) : search,
  );
  for (const [k, v] of params.entries()) {
    out[k] = v;
  }
  return out;
}

export function matchRoutePattern(routes, appPath) {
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
