// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

// Default deny. Install before navigation. Never delegate a request for a remote URL.
export async function offline(context, url) {
  const unexpected = [];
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
    if (u.origin === 'https://api.transitous.org' && new URL(route.request().frame().url()).pathname === '/messe/') {
      const fixture = { '/api/v5/stoptimes': { stopTimes: [] }, '/api/v1/geocode': [], '/api/v5/plan': { itineraries: [] } }[u.pathname];
      if (fixture) return route.fulfill({ json: fixture, headers: { 'Access-Control-Allow-Origin': origin } });
    }
    unexpected.push(u.href);
    return route.abort('blockedbyclient');
  });
  return unexpected;
}
