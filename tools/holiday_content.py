# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Local departure times from Transitous, cross-checked against the city planner.
Dates are the actual calendar dates after midnight. Never roll them over to a
new year without checking the trips and the operator's holiday notices again.
"""
CHECKED = "2027-01-01"
DAYS = {
    "2027-01-01": ("Neujahr", "New Year’s Day"),
    "2027-01-06": ("Heilige Drei Könige", "Epiphany"),
    "2027-03-08": ("Internationaler Frauentag", "International Women’s Day"),
    "2027-03-26": ("Karfreitag", "Good Friday"),
    "2027-03-29": ("Ostermontag", "Easter Monday"),
    "2027-05-01": ("Staatsfeiertag", "Labour Day"),
    "2027-05-06": ("Christi Himmelfahrt", "Ascension Day"),
    "2027-05-17": ("Pfingstmontag", "Whit Monday"),
    "2027-05-27": ("Fronleichnam", "Corpus Christi"),
}

# Each date is explicit, even when the same departures were found on several dates.
CITIES = {
    "vienna": {
        "stops": ["Wien Karlsplatz", "Wien Hauptbahnhof"],
        "line": "U1",
        "times": {
            "2027-01-01": "01:00 · 01:05 · 01:10 · 01:15",
            "2027-01-06": "01:10 · 01:25 · 01:40 · 01:55",
            "2027-03-29": "01:10 · 01:25 · 01:40 · 01:55",
        },
        "source": ("WienTourismus", "https://www.wien.info/de/reiseinfos/verkehr/u-bahn-362202"),
        "operator": ("Wiener Linien", "https://www.wienerlinien.at/fahrplaene"),
        "de": ("Fährt die Wiener U-Bahn an Feiertagen die ganze Nacht?",
               "In der Nacht vor einem Feiertag, Samstag oder Sonntag fährt die U-Bahn in der Regel alle 15 Minuten. Für die Heimfahrt nach der Silvesterfeier um 01:00 Uhr wählst du den 1. Jänner. Vom Karlsplatz zum Hauptbahnhof braucht die U1 drei Minuten."),
        "en": ("Does the Vienna U-Bahn run all night on public holidays?",
               "The U-Bahn usually runs every 15 minutes through the night before a public holiday, Saturday or Sunday. For a ride home at 01:00 on New Year’s Day, select 1 January. The U1 takes three minutes from Karlsplatz to the main station."),
    },
    "graz": {
        "stops": ["Graz Jakominiplatz", "Graz Hauptbahnhof"],
        "line": "N2",
        "times": {
            "2027-01-06": "00:30 · 01:30 · 02:30",
            "2027-03-29": "00:30 · 01:30 · 02:30",
            "2027-05-17": "00:30 · 01:30 · 02:30",
        },
        "source": ("Verbund Linie · Nightline (PDF)", "https://www.verbundlinie.at/images/service/pdfs/liniennetz/graz_nightline.pdf"),
        "de": ("Wann fährt die Grazer Nightline vor Feiertagen?",
               "Die Nightline fährt in den Nächten auf Samstag, Sonntag und Feiertage. Für die Nächte auf den 25. und 26. Dezember sowie auf Neujahr gilt dieser Fahrplan nicht. Zum Hauptbahnhof fährt die N2 in sechs Minuten. Wenn du die Fahrt um 00:30 Uhr verpasst, kommt die nächste an diesen drei Tagen um 01:30 Uhr."),
        "en": ("When do night buses run before public holidays in Graz?",
               "Night buses run before Saturdays, Sundays and public holidays. This timetable excludes the nights leading into 25 and 26 December and 1 January. The N2 takes six minutes to the main station. If you miss the 00:30 bus on any of these dates, the next one leaves at 01:30."),
    },
    "linz": {
        "stops": ["Linz/Donau Hauptplatz", "Linz/Donau Hauptbahnhof"],
        "line": "N82",
        "times": {
            "2027-03-29": "01:03 · 01:33 · 02:03 · 02:33",
            "2027-05-06": "01:03 · 01:33 · 02:03 · 02:33",
            "2027-05-27": "01:03 · 01:33 · 02:03 · 02:33",
        },
        "source": ("LINZ AG", "https://www.linzag.at/portal/de/privatkunden/unterwegs/fahrplanauskunft/nachtverkehr"),
        "de": ("Wie komme ich in Linz vor Feiertagen vom Hauptplatz zum Bahnhof?",
               "Die Nachtstraßenbahn N82 fährt in Richtung solarCity in sieben Minuten zum Hauptbahnhof. Die Nachtlinien N82, N83 und N84 fahren in den Nächten auf Samstag, Sonntag und Feiertage."),
        "en": ("How do I get from Hauptplatz to Linz station before a holiday?",
               "Take the N82 night tram towards solarCity. It takes seven minutes to reach the main station. The N82, N83 and N84 run on the nights before Saturdays, Sundays and public holidays."),
        "special": ("https://presse.linzag.at/news-linz-ag-linien-zu-silvester-im-einsatz?id=254690&l=deutsch&menueid=32984",
                    "Am 31. Dezember 2026 war die Haltestelle Hauptplatz wegen der Feier von etwa 18 Uhr bis voraussichtlich 01:00 Uhr aus dem Fahrplan genommen. Die Nachtlinien fuhren trotzdem.",
                    "On 31 December 2026, services were scheduled to skip Hauptplatz from about 18:00 until around 01:00 for the celebrations. Night services still ran."),
    },
    "salzburg": {
        "stops": ["Salzburg Hauptbahnhof", "Salzburg Polizeidirektion"],
        "line": "Obus 3",
        "times": {
            "2027-01-06": "00:04 · 00:34 · 01:04",
            "2027-05-01": "00:04 · 00:34 · 01:04",
        },
        "source": ("Salzburg AG", "https://www.salzburg-ag.at/bus-bahn/stadtverkehr/nachtstern-bustaxi.html"),
        "de": ("Welche Obusse fahren in Salzburg vor Feiertagen länger?",
               "Beim Nachtstern fahren die Linien 1, 3, 4, 5, 6, 7 und 10 freitags, samstags und vor Feiertagen ab 23 Uhr bis etwa 1 Uhr im Halbstundentakt. Vom Hauptbahnhof zur Polizeidirektion braucht der 3er nachts 18 Minuten."),
        "en": ("Which Salzburg trolleybuses run late before public holidays?",
               "On Fridays, Saturdays and evenings before public holidays, Nachtstern lines 1, 3, 4, 5, 6, 7 and 10 run every half hour from 23:00 until around 01:00. Trolleybus 3 takes 18 minutes from the station to Polizeidirektion at night."),
        "special": ("https://www.salzburg-ag.at/bus-bahn/aktuelle-meldungen/sonderfahrplaene-heilig-abend-und-silvester1.html",
                    "Am 31. Dezember 2026 galt bis etwa 22:45 Uhr der Samstagsfahrplan. Wegen Straßensperren in der Innenstadt fuhren die Busse danach bis etwa 04:30 Uhr nach Sonderfahrplan im Halbstundentakt.",
                    "On 31 December 2026, the Saturday timetable applied until about 22:45. With city centre streets closed, buses then ran every half hour on a special timetable until around 04:30."),
    },
    "innsbruck": {
        "stops": ["Innsbruck Hauptbahnhof", "Innsbruck Technik"],
        "line": "N2",
        "times": {
            "2027-01-06": "01:00 · 01:30 · 02:00",
            "2027-05-01": "01:00 · 01:30 · 02:00",
            "2027-05-27": "01:00 · 01:30 · 02:00",
        },
        "source": ("IVB", "https://www.ivb.at/fahrgast/mobilitaet/nachtangebote/"),
        "de": ("Wie fährt der Innsbrucker Nightliner an Feiertagen zur Technik?",
               "Die N2 bringt dich vom Hauptbahnhof ohne Umstieg zur Haltestelle Technik. Bei der Fahrt um 01:00 Uhr kommst du um 01:12 Uhr an. Wenn du an Heiligabend oder Silvester unterwegs bist, plane ohne das Anrufsammeltaxi ASTI. Es pausiert an beiden Abenden."),
        "en": ("Which Innsbruck night bus goes to Technik on public holidays?",
               "The N2 runs directly from the main station to Technik. The 01:00 bus arrives at 01:12. If you travel on Christmas Eve or New Year’s Eve, bear in mind that the ASTI shared taxi does not operate on either evening."),
    },
    "munich": {
        "stops": ["München Marienplatz", "München Münchner Freiheit"],
        "line": "U3 / U6",
        "times": {
            "2027-01-01": "01:32 U6 · 01:36 U3 · 01:42 U6",
            "2027-01-06": "01:36 U6 · 01:51 U3 · 02:06 U6",
        },
        "source": ("MVG", "https://www.mvg.de/verbindungen/nachtlinien.html"),
        "de": ("Fährt die Münchner U-Bahn vor Feiertagen durch?",
               "Vor Feiertagen sowie in den Nächten auf Samstag und Sonntag fahren U3 und U6 normalerweise je zweimal pro Stunde. Zwischen Marienplatz und Münchner Freiheit kannst du beide nehmen. In der Nacht auf den 6. Januar 2027 wechseln sie sich im Viertelstundentakt ab."),
        "en": ("Does the Munich U-Bahn run all night before public holidays?",
               "On nights before public holidays, Saturdays and Sundays, the U3 and U6 normally run twice an hour each. Both serve Marienplatz and Münchner Freiheit. In the early hours of 6 January 2027 they alternate to give you a train every 15 minutes."),
    },
    "nuremberg": {
        "stops": ["Nürnberg Hbf", "Nürnberg Herrnhütte"],
        "line": "N1",
        "times": {
            "2027-01-06": "02:00 · 03:00 · 04:00",
            "2027-03-26": "02:00 · 03:00 · 04:00",
            "2027-03-29": "02:00 · 03:00 · 04:00",
        },
        "source": ("VAG", "https://www.vag.de/fahrplan/nightliner"),
        "de": ("Wann fahren die Nürnberger NightLiner vor Feiertagen?",
               "Vor Samstagen, Sonntagen und Feiertagen fahren die Nachtbusse vom Hauptbahnhof in der Regel stündlich. Die N1 erreicht die Haltestelle Herrnhütte nach 14 Minuten. Für die Nacht von Gründonnerstag auf Karfreitag wählst du nach Mitternacht den 26. März 2027."),
        "en": ("When do Nuremberg NightLiner buses run before public holidays?",
               "Night buses usually leave the main station hourly on nights before Saturdays, Sundays and public holidays. The N1 takes 14 minutes to Herrnhütte. For a trip after midnight on the night leading into Good Friday, choose 26 March 2027."),
        "special": ("https://www.vag.de/ueber-uns/presse/aktuelle-pressemeldungen/detail/mit-der-vag-gut-ins-neue-jahr-1",
                    "In der Nacht zum 1. Januar 2027 fuhr die U-Bahn alle zehn Minuten. Die NightLiner ab Hauptbahnhof fuhren halbstündlich, im Nürnberger Landkreis stündlich.",
                    "On the night leading into 1 January 2027, the U-Bahn ran every ten minutes. NightLiners left the main station every half hour, with hourly service in the surrounding district."),
    },
    "berlin": {
        "stops": ["Berlin Alexanderplatz", "Berlin Hauptbahnhof"],
        "line": "S7 / S9",
        "times": {
            "2027-03-08": "02:00 S7 · 02:15 S9 · 02:30 S7 · 02:45 S9",
            "2027-03-26": "02:00 S7 · 02:15 S9 · 02:30 S7 · 02:45 S9",
            "2027-05-17": "02:15 S9 · 02:45 S9",
        },
        "source": ("S-Bahn Berlin", "https://sbahn.berlin/fahren/"),
        "de": ("Fährt die Berliner S-Bahn in der Nacht zum Frauentag?",
               "Ja. Der 8. März ist in Berlin ein Feiertag. Die S-Bahn fährt in der Nacht davor durch, auch wenn der Feiertag wie 2027 auf einen Montag fällt. Vom Alexanderplatz zum Hauptbahnhof brauchen S7 und S9 sechs Minuten."),
        "en": ("Does Berlin’s S-Bahn run overnight before International Women’s Day?",
               "Yes. March 8 is a public holiday in Berlin. The S-Bahn runs through the night before it, even when the holiday falls on a Monday as it does in 2027. The S7 and S9 take six minutes from Alexanderplatz to Hauptbahnhof."),
    },
    "zurich": {
        "stops": ["Zürich HB", "Winterthur"],
        "line": "SN6 / SN1",
        "times": {
            "2027-03-26": "01:35 SN6 · 02:05 SN1 · 02:35 SN6",
            "2027-05-06": "01:35 SN6 · 02:05 SN1 · 02:35 SN6",
            "2027-05-17": "01:35 SN6 · 02:05 SN1 · 02:35 SN6",
        },
        "source": ("ZVV", "https://www.zvv.ch/nachtnetz"),
        "de": ("Wie komme ich an Feiertagen nachts von Zürich nach Winterthur?",
               "Die Nachtzüge SN6 und SN1 fahren direkt nach Winterthur. Im ZVV genügt ein gültiger Fahrausweis für die Strecke. Die Zeiten unten sind die Abfahrten am Gleis. Der Routenplaner kann zusätzlich den Fussweg im Hauptbahnhof einrechnen."),
        "en": ("How do I get from Zurich to Winterthur at night on a public holiday?",
               "The SN6 and SN1 night trains go straight to Winterthur. A valid ZVV ticket for your route covers night services. These are train departure times at the platform. The planner may include the walk through the station as well."),
        "special": ("https://www.zvv.ch/de/freizeit-und-events/freizeittipps/events/Silvesterzauber.html",
                    "Zum Jahreswechsel 2026/27 fuhren S-Bahnen, Trams und Busse bis 04:00 Uhr, meist halbstündlich. Um Wartezeiten in Stadelhofen zu vermeiden, empfahl der ZVV unter anderem Zürich HB als Alternative.",
                    "On New Year’s Eve 2026/27, trains, trams and buses ran until 04:00, most every half hour. ZVV suggested Zürich HB as an alternative to avoid queues at Stadelhofen."),
    },
}
