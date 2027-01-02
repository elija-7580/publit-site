// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

// Default deny. Install before navigation. Never delegate a request for a remote URL.
export async function offline(context, url) {
  const unexpected = [];
  const stations = new Map();
  const origin = new URL(url).origin;
  // Exercise the site's own no-WebGL fallback without loading any map tiles or map SDK.
  await context.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return /webgl/i.test(kind) ? null : get.call(this, kind, ...args);
    };
  });
  await context.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin === origin) {
      if (u.pathname === '/api/wishes') return route.fulfill({ json: { wishes: [] } });
      return route.continue();
    }
    // The trade-show kiosk embeds MapLibre unconditionally and polls even without input.
    if (u.origin === 'https://cdnjs.cloudflare.com' && /^\/ajax\/libs\/maplibre-gl\/4\.7\.1\/maplibre-gl\.min\.(js|css)$/.test(u.pathname))
      return route.fulfill({ body: '', contentType: u.pathname.endsWith('.js') ? 'text/javascript' : 'text/css' });
    if (u.origin === 'https://api.transitous.org') {
      const path = new URL(route.request().frame().url()).pathname;
      const headers = { 'Access-Control-Allow-Origin': origin };
      // Route and line pages (also the ones in other languages) automatically look up their two endpoints. Keep their
      // real labels and use distinct local IDs for a deterministic empty timetable.
      if (/^\/(routes|verbindungen|lines|linien|hr|sl|bg|ro|bs|sr)\/[^/]+\/$/.test(path)) {
        const name = u.searchParams.get('text');
        if (u.pathname === '/api/v1/geocode' && name) {
          if (!stations.has(name)) stations.set(name, stations.size);
          const n = stations.get(name);
          const stop = { type: 'STOP', name, id: 'offline-' + n, lat: 48, lon: 14 + n / 100 };
          return route.fulfill({ json: [stop], headers });
        }
        if (u.pathname === '/api/v5/plan') return route.fulfill({ json: { itineraries: [] }, headers });
      }
      if (path === '/messe/') {
        const fixture = { '/api/v5/stoptimes': { stopTimes: [] }, '/api/v1/geocode': [], '/api/v5/plan': { itineraries: [] } }[u.pathname];
        if (fixture) return route.fulfill({ json: fixture, headers });
      }
    }
    unexpected.push(u.href);
    return route.abort('blockedbyclient');
  });
  return unexpected;
}

export async function watch(context, page, baseURL) {
  const issues = await offline(context, baseURL);
  page.on('pageerror', e => issues.push('error ' + e.message));
  page.on('console', m => {
    if (m.type() === 'error') issues.push('console ' + m.text());
  });
  page.on('response', r => {
    if (r.status() >= 400) issues.push('HTTP ' + r.status() + ' ' + r.url());
  });
  // Browsers can drop a lazy image when its source is reassigned or the
  // document is replaced. Verify that exact local file independently. The
  // layout pass also decodes every image in the actual page, in both schemes.
  const interrupted = new Set();
  page.on('requestfailed', r => {
    const reason = r.failure()?.errorText;
    if (r.resourceType() === 'image' && new URL(r.url()).origin === new URL(baseURL).origin &&
        ['NS_BINDING_ABORTED', 'net::ERR_ABORTED', 'Load request cancelled'].includes(reason)) {
      interrupted.add(r.url());
    } else issues.push(r.url() + ' ' + reason);
  });
  async function finish() {
    await Promise.all([...interrupted].map(async url => {
      const response = await context.request.get(url, { maxRedirects: 0, timeout: 5000 });
      try {
        if (!response.ok() || !response.headers()['content-type']?.startsWith('image/') ||
            !(await response.body()).length) issues.push('unavailable image ' + url);
      } finally { await response.dispose(); }
    }));
    return issues;
  }
  return { issues, finish };
}
