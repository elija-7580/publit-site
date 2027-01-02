// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
(() => {
  const panel = document.getElementById('find-airport');
  const input = panel.querySelector('#airport-query');
  const results = panel.querySelector('#airport-results');
  const more = panel.querySelector('#airport-more');
  const status = panel.querySelector('#airport-status');
  const regions = typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames('en', { type: 'region' }) : null;
  const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ø/g,'o').replace(/ł/g,'l');
  const airports = JSON.parse(panel.querySelector('#airport-data').textContent)
    .map(([code, name, city, country, origin, target, slug, alias]) => {
      const region = regions?.of(country) || country;
      // In #q the planner treats a standalone dash as a route separator.
      const stop = s => s.replace(/\s+[-–]\s+/g, ' ');
      return {code, name, city, region, origin: origin || stop(name), target: target || stop(city),
        slug, key: norm([code, name, city, region, origin, target, alias].join(' '))};
    });
  const featured = ['VIE','LHR','CDG'];
  let matches, limit;
  function link(label, href) {
    const a = document.createElement('a');
    a.textContent = label;
    a.href = href;
    return a;
  }
  function render() {
    results.replaceChildren();
    for (const {code, name, origin, region, target, slug} of matches.slice(0,limit)) {
      const card = document.createElement('article');
      const heading = document.createElement('h3');
      heading.textContent = code + ' · ' + name;
      const place = document.createElement('p');
      place.textContent = region + ' · ' + (slug ? 'Connection to ' : 'Suggested destination: ') + target;
      const actions = document.createElement('div');
      const trip = (a,b) => '/routenplaner/#q=' + encodeURIComponent(a + ' to ' + b);
      actions.append(link('From airport →',trip(origin,target)),link('To airport →',trip(target,origin)));
      if (slug) actions.append(link('Transport guide →','/airports/'+slug+'/'));
      card.append(heading,place,actions);
      results.append(card);
    }
    if (!matches.length) results.append(link('Enter your own stops in the route planner →','/routenplaner/'));
    more.hidden = limit >= matches.length;
    status.textContent = !input.value.trim() ? 'Popular airports' : matches.length
      ? 'Showing ' + Math.min(limit,matches.length) + ' of ' + matches.length
      : 'No match. Try a three-letter airport code or another spelling.';
  }
  function filter() {
    const q = norm(input.value.trim());
    const words = q.split(/\s+/);
    matches = q ? airports.filter(a => words.every(w => a.key.includes(w)))
      .sort((a,b) => Number(b.code.toLowerCase()===q) - Number(a.code.toLowerCase()===q))
      : featured.map(code => airports.find(a=>a.code===code));
    limit = 6;
    render();
  }
  more.addEventListener('click', () => {
    const firstNew = limit;
    limit += 12;
    render();
    results.children[firstNew]?.querySelector('a')?.focus();
  });
  input.addEventListener('input', filter);
  filter();
  panel.querySelector('.airport-controls').hidden = false;
})();
