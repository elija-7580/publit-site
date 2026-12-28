// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
// Croatian for the route planner (planner.js) on the pages of tools/local.py. tools/local.py also reads the form labels from here.
window.PUBLIT_LANG = {
  code: 'hr', locale: 'hr-HR',
  modes: { HIGHSPEED_RAIL: 'Brzi vlak velikih brzina', LONG_DISTANCE: 'Međugradski vlak', NIGHT_RAIL: 'Noćni vlak', REGIONAL_RAIL: 'Regionalni vlak', REGIONAL_FAST_RAIL: 'Regionalni vlak', RAIL: 'Vlak', SUBURBAN: 'Prigradski vlak', METRO: 'Prigradski vlak', SUBWAY: 'Metro', TRAM: 'Tramvaj', BUS: 'Autobus', COACH: 'Međugradski autobus', FLEX: 'Autobus na poziv', FERRY: 'Trajekt', AIRPLANE: 'Let', FUNICULAR: 'Uspinjača', AERIAL_LIFT: 'Žičara', CABLE_CAR: 'Žičara', ODM: 'Prijevoz na poziv' },
  txt: {
    from: 'Od', to: 'Do', fromPh: 'Stanica, mjesto ili adresa', toPh: 'Stanica, mjesto ili adresa', here: 'Moja lokacija', swap: 'Zamijeni polazište i odredište',
    now: 'Sada', dep: 'Polazak', arr: 'Dolazak', go: 'Traži vezu',
    note: 'Pretraga ide izravno iz vašeg preglednika na <a href="https://transitous.org/" rel="noopener">Transitous</a>. Publit je ne sprema. <a href="https://transitous.org/sources/" rel="noopener">Izvori podataka</a> · <a href="../privacy/">Privatnost (engleski)</a>',
    emptyT: 'Kamo putujete?', emptyX: 'Upišite polazište i odredište ili isprobajte primjer:', results: 'Veze', earlier: 'Ranije', later: 'Kasnije',
    transfers: n => n === 0 ? 'bez presjedanja' : 'presjedanja: ' + n, walk: 'Pješice', min: 'min', h: 'h', plat: 'Peron', dir: 'smjer', stops: n => 'stanica: ' + n, ontime: 'na vrijeme', live: 'Uživo', cancelled: 'Otkazano',
    noneT: 'Veza nije pronađena.', noneX: 'Probajte drugo vrijeme ili veću stanicu u blizini. Otvoreni vozni redovi ne postoje svugdje.',
    errT: 'Pretraga nije uspjela.', errX: 'Usluga trenutačno nije dostupna. Pokušajte ponovno za nekoliko sekundi.', pickT: 'Mjesto nije pronađeno.', pickX: s => `Nema rezultata za „${s}”. Odaberite prijedlog s popisa.`,
    geoT: 'Lokacija nije dostupna.', geoErr: 'Lokaciju nije moguće odrediti. Pokušajte ponovno ili upišite polazište.', geoDenied: 'Preglednik ne smije koristiti lokaciju. Dopustite je u postavkama ili upišite polazište.',
    sameT: 'Polazište i odredište su isti.', sameX: 'Odaberite drugo odredište.', dateT: 'Za taj datum nema voznog reda.', dateX: 'Vozni redovi obično su objavljeni za sljedećih nekoliko mjeseci. Odaberite bliži datum.',
    offT: 'Nema internetske veze.', offX: 'Potražite ponovno kad budete na mreži.', retry: 'Pokušaj ponovno',
    open: 'Otvori u Publitu', buy: p => `Kupi kartu · ${p}`, buyN: (n, p) => p ? `Karte: ${n} · ${p}` : `Kupi karte: ${n}`, share: 'Podijeli poveznicu', copied: 'Poveznica kopirana', arrive: 'Dolazak', mapA: 'Karta s odabranom vezom', noMap: 'Karta treba WebGL, koji vaš preglednik trenutačno ne nudi. Veze rade i bez karte.', wait: 'Vrijeme presjedanja', fastest: 'Najbrže', fewest: 'Najmanje presjedanja',
    appT: 'Na putu vas vodi aplikacija.', appX: 'Publit pokazuje kašnjenja uživo, podsjeća vas na izlazak i nalazi novu vezu kad jedna propadne.', appB: 'Preuzmi aplikaciju',
    changeAt: 'Presjedanje', spare: d => `imate ${d}`, tight: 'Vrlo tijesno', missed: 'Neće uspjeti', station: n => `Promjena stanice: dalje s ${n}`,
    samePlat: p => `Isti peron ${p}`, platTo: (a, b) => `S perona ${a} na peron ${b}`, toPlat: p => `Dalje s perona ${p}`, fromPlat: p => `Dolazak na peron ${p}`,
    gleis: 'Peron', platWas: w => `Promijenjeno, bio je ${w}`, planned: 'Vozni red', access: 'bez stepenica', reserve: 'Obavezna rezervacija', bikes: 'Dopušten bicikl', more: 'Više kod prijevoznika', stopX: 'Stanica otkazana',
    inter: n => 'međustanica: ' + n, tix: 'Karte', tixX: 'Izravno kod prijevoznika.', types: { STOP: 'Stanica', ADDRESS: 'Adresa', PLACE: 'Mjesto' },
  },
};
