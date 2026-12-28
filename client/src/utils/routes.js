export const VALID_PAGES = new Set([
  'home',
  'events',
  'about',
  'gallery',
  'contact',
  'register',
  'admin',
]);

export function getBasePath() {
  const raw = import.meta.env.BASE_URL || '/';
  const cleaned = raw.replace(/\/+$/, '');
  return cleaned === '/' ? '' : cleaned;
}

export function pageHref(page) {
  const base = getBasePath();
  if (!page || page === 'home') {
    return base ? `${base}/` : '/';
  }
  return `${base}/${page}`;
}

export function routeFromPathname(pathname) {
  const base = getBasePath();
  let rel = pathname || '/';
  if (base && rel.startsWith(base)) {
    rel = rel.slice(base.length);
  }
  const seg = rel.replace(/^\/+|\/+$/g, '').split('/')[0]?.toLowerCase() || '';
  if (!seg || seg === 'index.html' || seg === 'home') return 'home';
  if (VALID_PAGES.has(seg)) return seg;
  return null;
}

export function parseCurrentRoute() {
  const fromPath = routeFromPathname(window.location.pathname);
  if (fromPath && fromPath !== 'home') {
    return fromPath;
  }
  const rawHash = (window.location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
  if (rawHash) {
    const hashKey = rawHash.split(/[/?]/)[0];
    if (VALID_PAGES.has(hashKey)) {
      return hashKey;
    }
  }
  return 'home';
}

export function pushRoute(page, { replace = false } = {}) {
  const target = VALID_PAGES.has(page) ? page : 'home';
  const url = pageHref(target);
  const current = window.location.pathname + window.location.hash;
  if (current !== url) {
    if (replace) {
      window.history.replaceState({}, '', url);
    } else {
      window.history.pushState({}, '', url);
    }
    window.dispatchEvent(new Event('popstate'));
  }
  return target;
}
