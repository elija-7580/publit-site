// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
// Serbian (Latin script) for the route planner (planner.js) on the pages of tools/local.py. tools/local.py also reads the form labels from here.
window.PUBLIT_LANG = {
  code: 'sr', geo: 'sr-Latn', locale: 'sr-Latn-RS',
  modes: { HIGHSPEED_RAIL: 'Brzi voz', LONG_DISTANCE: 'Međugradski voz', NIGHT_RAIL: 'Noćni voz', REGIONAL_RAIL: 'Regionalni voz', REGIONAL_FAST_RAIL: 'Regionalni voz', RAIL: 'Voz', SUBURBAN: 'Gradski voz', METRO: 'Gradski voz', SUBWAY: 'Metro', TRAM: 'Tramvaj', BUS: 'Autobus', COACH: 'Međugradski autobus', FLEX: 'Autobus na poziv', FERRY: 'Trajekt', AIRPLANE: 'Let', FUNICULAR: 'Uspinjača', AERIAL_LIFT: 'Žičara', CABLE_CAR: 'Žičara', ODM: 'Prevoz na poziv' },
  txt: {
    from: 'Od', to: 'Do', fromPh: 'Stanica, mesto ili adresa', toPh: 'Stanica, mesto ili adresa', here: 'Moja lokacija', swap: 'Zameni polazište i odredište',
    now: 'Sada', dep: 'Polazak', arr: 'Dolazak', go: 'Traži vezu',
    note: 'Pretraga ide direktno iz vašeg pregledača na <a href="https://transitous.org/" rel="noopener">Transitous</a>. Publit je ne čuva. <a href="https://transitous.org/sources/" rel="noopener">Izvori podataka</a> · <a href="../privacy/">Privatnost (engleski)</a>',
    emptyT: 'Kuda putujete?', emptyX: 'Unesite polazište i odredište ili probajte primer:', results: 'Veze', earlier: 'Ranije', later: 'Kasnije',
    transfers: n => n === 0 ? 'bez presedanja' : 'presedanja: ' + n, walk: 'Peške', min: 'min', h: 'h', plat: 'Peron', dir: 'smer', stops: n => 'stanica: ' + n, ontime: 'na vreme', live: 'Uživo', cancelled: 'Otkazano',
    noneT: 'Veza nije pronađena.', noneX: 'Probajte drugo vreme ili veću stanicu u blizini. Otvoreni redovi vožnje ne postoje svuda.',
    errT: 'Pretraga nije uspela.', errX: 'Usluga trenutno nije dostupna. Pokušajte ponovo za nekoliko sekundi.', pickT: 'Mesto nije pronađeno.', pickX: s => `Nema rezultata za „${s}”. Izaberite predlog sa liste.`,
    geoT: 'Lokacija nije dostupna.', geoErr: 'Lokaciju nije moguće odrediti. Pokušajte ponovo ili unesite polazište.', geoDenied: 'Pregledač ne sme da koristi lokaciju. Dozvolite je u podešavanjima ili unesite polazište.',
    sameT: 'Polazište i odredište su isti.', sameX: 'Izaberite drugo odredište.', dateT: 'Za taj datum nema reda vožnje.', dateX: 'Redovi vožnje su obično objavljeni za narednih nekoliko meseci. Izaberite bliži datum.',
    offT: 'Nema internet veze.', offX: 'Potražite ponovo kad budete na mreži.', retry: 'Pokušaj ponovo',
    open: 'Otvori u Publitu', buy: p => `Kupi kartu · ${p}`, buyN: (n, p) => p ? `Karte: ${n} · ${p}` : `Kupi karte: ${n}`, share: 'Podeli link', copied: 'Link kopiran', arrive: 'Dolazak', mapA: 'Mapa sa izabranom vezom', noMap: 'Mapa zahteva WebGL, koji vaš pregledač trenutno ne nudi. Veze rade i bez mape.', wait: 'Vreme presedanja', fastest: 'Najbrže', fewest: 'Najmanje presedanja',
    appT: 'Na putu vas vodi aplikacija.', appX: 'Publit prikazuje kašnjenja uživo, podseća vas na izlazak i nalazi novu vezu kad jedna propadne.', appB: 'Preuzmi aplikaciju',
    changeAt: 'Presedanje', spare: d => `imate ${d}`, tight: 'Veoma tesno', missed: 'Neće uspeti', station: n => `Promena stanice: dalje sa ${n}`,
    samePlat: p => `Isti peron ${p}`, platTo: (a, b) => `Sa perona ${a} na peron ${b}`, toPlat: p => `Dalje sa perona ${p}`, fromPlat: p => `Dolazak na peron ${p}`,
    gleis: 'Peron', platWas: w => `Promenjeno, bio je ${w}`, planned: 'Red vožnje', access: 'bez stepenica', reserve: 'Obavezna rezervacija', bikes: 'Dozvoljen bicikl', more: 'Više kod prevoznika', stopX: 'Stanica otkazana',
    inter: n => 'međustanica: ' + n, tix: 'Karte', tixX: 'Direktno kod prevoznika.', types: { STOP: 'Stanica', ADDRESS: 'Adresa', PLACE: 'Mesto' },
  },
};
