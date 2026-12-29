// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
(() => {
  const input = document.getElementById('directory-search');
  const count = document.getElementById('directory-count');
  if (!input || !count) return;
  const normalize = value => value.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  const groups = [...document.querySelectorAll('.directory-group')].map(group => ({
    group, open: group.open, links: [...group.querySelectorAll('[data-directory-link]')].map(link => ({link, text:normalize(link.textContent+' '+link.getAttribute('href'))}))
  }));
  const initial = count.textContent;
  input.addEventListener('input', () => {
    const words = normalize(input.value).trim().split(/\s+/).filter(Boolean);
    let shown=0;
    groups.forEach(({group,open,links}) => {
      let matches=0;
      links.forEach(({link,text}) => {
        const match = words.every(word => text.includes(word));
        link.hidden = !match;
        matches += Number(match);
      });
      shown += matches;
      group.hidden = matches===0;
      group.open = words.length ? matches>0 : open;
    });
    count.textContent=words.length ? String(shown) : initial;
  });
})();
