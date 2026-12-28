// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
// Slovenian for the route planner (planner.js) on the pages of tools/local.py. tools/local.py also reads the form labels from here.
window.PUBLIT_LANG = {
  code: 'sl', locale: 'sl-SI',
  modes: { HIGHSPEED_RAIL: 'Hitri vlak', LONG_DISTANCE: 'Vlak na dolge razdalje', NIGHT_RAIL: 'Nočni vlak', REGIONAL_RAIL: 'Regionalni vlak', REGIONAL_FAST_RAIL: 'Regionalni vlak', RAIL: 'Vlak', SUBURBAN: 'Primestni vlak', METRO: 'Primestni vlak', SUBWAY: 'Metro', TRAM: 'Tramvaj', BUS: 'Avtobus', COACH: 'Medkrajevni avtobus', FLEX: 'Avtobus na klic', FERRY: 'Trajekt', AIRPLANE: 'Let', FUNICULAR: 'Vzpenjača', AERIAL_LIFT: 'Žičnica', CABLE_CAR: 'Žičnica', ODM: 'Prevoz na klic' },
  txt: {
    from: 'Od', to: 'Do', fromPh: 'Postaja, kraj ali naslov', toPh: 'Postaja, kraj ali naslov', here: 'Moja lokacija', swap: 'Zamenjaj začetek in cilj',
    now: 'Zdaj', dep: 'Odhod', arr: 'Prihod', go: 'Išči povezavo',
    note: 'Iskanje gre neposredno iz vašega brskalnika na <a href="https://transitous.org/" rel="noopener">Transitous</a>. Publit ga ne shrani. <a href="https://transitous.org/sources/" rel="noopener">Viri podatkov</a> · <a href="../privacy/">Zasebnost (angleško)</a>',
    emptyT: 'Kam potujete?', emptyX: 'Vnesite začetek in cilj ali poskusite primer:', results: 'Povezave', earlier: 'Prej', later: 'Pozneje',
    transfers: n => n === 0 ? 'brez prestopanja' : 'prestopi: ' + n, walk: 'Peš', min: 'min', h: 'h', plat: 'Peron', dir: 'smer', stops: n => 'postaj: ' + n, ontime: 'točno', live: 'V živo', cancelled: 'Odpovedano',
    noneT: 'Povezave ni bilo mogoče najti.', noneX: 'Poskusite z drugim časom ali večjo postajo v bližini. Odprti vozni redi ne obstajajo povsod.',
    errT: 'Iskanje ni uspelo.', errX: 'Storitev trenutno ni dosegljiva. Poskusite znova čez nekaj sekund.', pickT: 'Kraja ni bilo mogoče najti.', pickX: s => `Za »${s}« ni zadetkov. Izberite predlog s seznama.`,
    geoT: 'Lokacija ni na voljo.', geoErr: 'Lokacije ni bilo mogoče določiti. Poskusite znova ali vnesite začetek.', geoDenied: 'Brskalnik ne sme uporabljati lokacije. Dovolite jo v nastavitvah ali vnesite začetek.',
    sameT: 'Začetek in cilj sta enaka.', sameX: 'Izberite drug cilj.', dateT: 'Za ta datum ni voznega reda.', dateX: 'Vozni redi so običajno objavljeni za naslednjih nekaj mesecev. Izberite bližji datum.',
    offT: 'Ni internetne povezave.', offX: 'Poskusite znova, ko boste na spletu.', retry: 'Poskusi znova',
    open: 'Odpri v Publitu', buy: p => `Kupi vozovnico · ${p}`, buyN: (n, p) => p ? `Vozovnice: ${n} · ${p}` : `Kupi vozovnice: ${n}`, share: 'Deli povezavo', copied: 'Povezava kopirana', arrive: 'Prihod', mapA: 'Zemljevid z izbrano povezavo', noMap: 'Zemljevid potrebuje WebGL, ki ga vaš brskalnik trenutno ne ponuja. Povezave delujejo tudi brez zemljevida.', wait: 'Čas za prestop', fastest: 'Najhitreje', fewest: 'Najmanj prestopov',
    appT: 'Na poti vas vodi aplikacija.', appX: 'Publit prikazuje zamude v živo, vas opomni na izstop in najde novo povezavo, ko ena odpade.', appB: 'Prenesi aplikacijo',
    changeAt: 'Prestop', spare: d => `na voljo ${d}`, tight: 'Zelo tesno', missed: 'Ne bo šlo', station: n => `Menjava postaje: naprej s postaje ${n}`,
    samePlat: p => `Isti peron ${p}`, platTo: (a, b) => `S perona ${a} na peron ${b}`, toPlat: p => `Naprej s perona ${p}`, fromPlat: p => `Prihod na peron ${p}`,
    gleis: 'Peron', platWas: w => `Spremenjeno, prej ${w}`, planned: 'Vozni red', access: 'brez stopnic', reserve: 'Obvezna rezervacija', bikes: 'Kolesa dovoljena', more: 'Več pri prevozniku', stopX: 'Postanek odpade',
    inter: n => 'vmesnih postaj: ' + n, tix: 'Vozovnice', tixX: 'Neposredno pri prevoznikih.', types: { STOP: 'Postaja', ADDRESS: 'Naslov', PLACE: 'Kraj' },
  },
};
