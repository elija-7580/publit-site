// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
// Romanian for the route planner (planner.js) on the pages of tools/local.py. tools/local.py also reads the form labels from here.
window.PUBLIT_LANG = {
  code: 'ro', locale: 'ro-RO',
  modes: { HIGHSPEED_RAIL: 'Tren de mare viteză', LONG_DISTANCE: 'Tren de lung parcurs', NIGHT_RAIL: 'Tren de noapte', REGIONAL_RAIL: 'Tren regional', REGIONAL_FAST_RAIL: 'Tren regional', RAIL: 'Tren', SUBURBAN: 'Tren suburban', METRO: 'Tren suburban', SUBWAY: 'Metrou', TRAM: 'Tramvai', BUS: 'Autobuz', COACH: 'Autocar', FLEX: 'Autobuz la cerere', FERRY: 'Feribot', AIRPLANE: 'Zbor', FUNICULAR: 'Funicular', AERIAL_LIFT: 'Telecabină', CABLE_CAR: 'Telecabină', ODM: 'Transport la cerere' },
  txt: {
    from: 'De la', to: 'La', fromPh: 'Stație, loc sau adresă', toPh: 'Stație, loc sau adresă', here: 'Locația mea', swap: 'Inversează plecarea și destinația',
    now: 'Acum', dep: 'Plecare', arr: 'Sosire', go: 'Caută legătura',
    note: 'Căutarea merge direct din browserul tău la <a href="https://transitous.org/" rel="noopener">Transitous</a>. Publit nu o salvează. <a href="https://transitous.org/sources/" rel="noopener">Surse de date</a> · <a href="../privacy/">Confidențialitate (în engleză)</a>',
    emptyT: 'Încotro?', emptyX: 'Scrie plecarea și destinația sau încearcă un exemplu:', results: 'Legături', earlier: 'Mai devreme', later: 'Mai târziu',
    transfers: n => n === 0 ? 'direct' : n === 1 ? 'o schimbare' : n + ' schimbări', walk: 'Pe jos', min: 'min', h: 'h', plat: 'Peron', dir: 'spre', stops: n => n === 1 ? 'o stație' : n % 100 === 0 || n % 100 >= 20 ? n + ' de stații' : n + ' stații', ontime: 'la timp', live: 'Live', cancelled: 'Anulat',
    noneT: 'Nu am găsit nicio legătură.', noneX: 'Încearcă altă oră sau o stație mai mare din apropiere. Orarele deschise nu există peste tot.',
    errT: 'Căutarea nu a reușit.', errX: 'Serviciul nu este disponibil acum. Încearcă din nou peste câteva secunde.', pickT: 'Locul nu a fost găsit.', pickX: s => `Niciun rezultat pentru „${s}”. Alege o sugestie din listă.`,
    geoT: 'Locația nu este disponibilă.', geoErr: 'Locația nu a putut fi determinată. Încearcă din nou sau scrie plecarea.', geoDenied: 'Browserul nu are voie să folosească locația. Permite accesul din setări sau scrie plecarea.',
    sameT: 'Plecarea și destinația sunt identice.', sameX: 'Alege altă destinație.', dateT: 'Nu există orar pentru această dată.', dateX: 'Orarele sunt publicate de obicei pentru următoarele luni. Alege o dată mai apropiată.',
    offT: 'Fără conexiune la internet.', offX: 'Caută din nou când ești online.', retry: 'Încearcă din nou',
    open: 'Deschide în Publit', buy: p => `Cumpără bilet · ${p}`, buyN: (n, p) => p ? `Bilete: ${n} · ${p}` : `Cumpără bilete: ${n}`, share: 'Distribuie linkul', copied: 'Link copiat', arrive: 'Sosire', mapA: 'Harta cu legătura aleasă', noMap: 'Harta are nevoie de WebGL, pe care browserul tău nu îl oferă acum. Legăturile funcționează și fără hartă.', wait: 'Timp de schimbare', fastest: 'Cea mai rapidă', fewest: 'Cele mai puține schimbări',
    appT: 'Pe drum te ghidează aplicația.', appX: 'Publit arată întârzierile în timp real, îți amintește să cobori și găsește o legătură nouă când una cade.', appB: 'Descarcă aplicația',
    changeAt: 'Schimbare', spare: d => `ai ${d}`, tight: 'Foarte strâns', missed: 'Nu se mai poate', station: n => `Schimbi stația: continui de la ${n}`,
    samePlat: p => `Același peron ${p}`, platTo: (a, b) => `De la peronul ${a} la peronul ${b}`, toPlat: p => `Continui de la peronul ${p}`, fromPlat: p => `Sosire la peronul ${p}`,
    gleis: 'Linia', platWas: w => `Schimbat, era ${w}`, planned: 'Orar', access: 'fără trepte', reserve: 'Rezervare obligatorie', bikes: 'Biciclete permise', more: 'Mai mult la operator', stopX: 'Oprire anulată',
    inter: n => n === 1 ? 'o stație intermediară' : n % 100 === 0 || n % 100 >= 20 ? n + ' de stații intermediare' : n + ' stații intermediare', tix: 'Bilete', tixX: 'Direct de la operatori.', types: { STOP: 'Stație', ADDRESS: 'Adresă', PLACE: 'Loc' },
  },
};
