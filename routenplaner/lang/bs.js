// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
// Bosnian for the route planner (planner.js) on the pages of tools/local.py. tools/local.py also reads the form labels from here.
window.PUBLIT_LANG = {
  code: 'bs', geo: 'hr', locale: 'bs-Latn-BA',
  modes: { HIGHSPEED_RAIL: 'Brzi voz', LONG_DISTANCE: 'Međugradski voz', NIGHT_RAIL: 'Noćni voz', REGIONAL_RAIL: 'Regionalni voz', REGIONAL_FAST_RAIL: 'Regionalni voz', RAIL: 'Voz', SUBURBAN: 'Prigradski voz', METRO: 'Prigradski voz', SUBWAY: 'Metro', TRAM: 'Tramvaj', BUS: 'Autobus', COACH: 'Međugradski autobus', FLEX: 'Autobus na poziv', FERRY: 'Trajekt', AIRPLANE: 'Let', FUNICULAR: 'Uspinjača', AERIAL_LIFT: 'Žičara', CABLE_CAR: 'Žičara', ODM: 'Prevoz na poziv' },
  txt: {
    from: 'Od', to: 'Do', fromPh: 'Stanica, mjesto ili adresa', toPh: 'Stanica, mjesto ili adresa', here: 'Moja lokacija', swap: 'Zamijeni polazište i odredište',
    now: 'Sada', dep: 'Polazak', arr: 'Dolazak', go: 'Traži vezu',
    note: 'Pretraga ide direktno iz vašeg preglednika na <a href="https://transitous.org/" rel="noopener">Transitous</a>. Publit je ne sprema. <a href="https://transitous.org/sources/" rel="noopener">Izvori podataka</a> · <a href="../privacy/">Privatnost (engleski)</a>',
    emptyT: 'Kamo putujete?', emptyX: 'Upišite polazište i odredište ili isprobajte primjer:', results: 'Veze', earlier: 'Ranije', later: 'Kasnije',
    transfers: n => n === 0 ? 'bez presjedanja' : 'presjedanja: ' + n, walk: 'Pješice', min: 'min', h: 'h', plat: 'Peron', dir: 'smjer', stops: n => 'stanica: ' + n, ontime: 'na vrijeme', live: 'Uživo', cancelled: 'Otkazano',
    noneT: 'Veza nije pronađena.', noneX: 'Probajte drugo vrijeme ili veću stanicu u blizini. Otvoreni redovi vožnje ne postoje svugdje.',
    errT: 'Pretraga nije uspjela.', errX: 'Usluga trenutno nije dostupna. Pokušajte ponovo za nekoliko sekundi.', pickT: 'Mjesto nije pronađeno.', pickX: s => `Nema rezultata za „${s}”. Odaberite prijedlog s popisa.`,
    geoT: 'Lokacija nije dostupna.', geoErr: 'Lokaciju nije moguće odrediti. Pokušajte ponovo ili upišite polazište.', geoDenied: 'Preglednik ne smije koristiti lokaciju. Dozvolite je u postavkama ili upišite polazište.',
    sameT: 'Polazište i odredište su isti.', sameX: 'Odaberite drugo odredište.', dateT: 'Za taj datum nema reda vožnje.', dateX: 'Redovi vožnje su obično objavljeni za sljedećih nekoliko mjeseci. Odaberite bliži datum.',
    offT: 'Nema internet veze.', offX: 'Potražite ponovo kad budete na mreži.', retry: 'Pokušaj ponovo',
    open: 'Otvori u Publitu', buy: p => `Kupi kartu · ${p}`, buyN: (n, p) => p ? `Karte: ${n} · ${p}` : `Kupi karte: ${n}`, share: 'Podijeli link', copied: 'Link kopiran', arrive: 'Dolazak', mapA: 'Mapa s odabranom vezom', noMap: 'Mapa treba WebGL, koji vaš preglednik trenutno ne nudi. Veze rade i bez mape.', wait: 'Vrijeme presjedanja', fastest: 'Najbrže', fewest: 'Najmanje presjedanja',
    appT: 'Na putu vas vodi aplikacija.', appX: 'Publit pokazuje kašnjenja uživo, podsjeća vas na izlazak i nalazi novu vezu kad jedna propadne.', appB: 'Preuzmi aplikaciju',
    changeAt: 'Presjedanje', spare: d => `imate ${d}`, tight: 'Vrlo tijesno', missed: 'Neće uspjeti', station: n => `Promjena stanice: dalje s ${n}`,
    samePlat: p => `Isti peron ${p}`, platTo: (a, b) => `S perona ${a} na peron ${b}`, toPlat: p => `Dalje s perona ${p}`, fromPlat: p => `Dolazak na peron ${p}`,
    gleis: 'Peron', platWas: w => `Promijenjeno, bio je ${w}`, planned: 'Red vožnje', access: 'bez stepenica', reserve: 'Obavezna rezervacija', bikes: 'Dozvoljen bicikl', more: 'Više kod prevoznika', stopX: 'Stanica otkazana',
    inter: n => 'međustanica: ' + n, tix: 'Karte', tixX: 'Direktno kod prevoznika.', types: { STOP: 'Stanica', ADDRESS: 'Adresa', PLACE: 'Mjesto' },
  },
};
