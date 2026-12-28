// Routes browser `/api/*` requests to Base by PookieTech Functions when `VITE_API_BASE` is set
// (e.g. `https://base.pookietech.com/fn/nollywood-top`). When unset, `/api/*` hits local Express.

export function resolveApiUrl(inputPath: string): string {
  const apiBase = String(import.meta.env.VITE_API_BASE || '').trim().replace(/\/+$/, '');
  if (!apiBase || !inputPath.startsWith('/api/')) return inputPath;

  const url = new URL(inputPath, 'http://localhost');
  const route = url.pathname.replace(/^\/api\//, '');
  const qs = url.searchParams.toString();
  const suffix = qs ? `&${qs}` : '';

  if (route.startsWith('control-nwood/ai/')) {
    return `${apiBase}/ai?route=${encodeURIComponent(route.slice('control-nwood/ai/'.length))}${suffix}`;
  }
  if (route.startsWith('control-nwood/sync/')) {
    return `${apiBase}/sync?route=${encodeURIComponent(route.slice('control-nwood/sync/'.length))}${suffix}`;
  }
  if (route.startsWith('control-nwood/')) {
    return `${apiBase}/admin?route=${encodeURIComponent(route.slice('control-nwood/'.length))}${suffix}`;
  }
  if (route === 'contact' || route === 'analytics/hit') {
    return `${apiBase}/public?route=${encodeURIComponent(route)}${suffix}`;
  }
  return `${apiBase}/catalog?route=${encodeURIComponent(route)}${suffix}`;
}

export function installApiBaseFetch(): void {
  const apiBase = String(import.meta.env.VITE_API_BASE || '').trim();
  if (!apiBase || typeof window === 'undefined') return;
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === 'string' && input.startsWith('/api/')) {
      return originalFetch(resolveApiUrl(input), init);
    }
    return originalFetch(input, init);
  };
}
