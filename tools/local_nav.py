# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Static, crawlable navigation for the six South-East European editions."""
import html
import re

# Keep these in the same order as KEYS. Shared product names need no translation.
KEYS = (
    "skip navFeat navRoute navCov navAccount navBiz navGet navWishes navCities "
    "navPress navAbout navSupport footClaim fProd fBiz fMore fProj footOps "
    "footContact footMap footIphone footVienna footEurope footCountries footAlt "
    "footGuides footSources footPrivacy footTerms footImprint footData"
).split()
ROWS = {
    "hr": ["Preskoči na sadržaj", "Značajke", "Planer putovanja", "Pokrivenost", "Račun", "Za poslovne korisnike", "Preuzmi aplikaciju", "Prijedlozi", "Za gradove", "Mediji", "O Publitu", "Podrži Publit", "Jedna aplikacija za gradski i međugradski prijevoz diljem Europe. Razvijena u Beču, otvorenog koda.", "Proizvod", "Poslovanje", "Više", "Projekt", "Prijevoznici", "Kontakt", "Karta uživo", "iPhone beta", "Javni prijevoz u Beču", "Javni prijevoz u Europi", "Planer po državama", "Alternative i usporedbe", "Vodiči", "Izvori podataka", "Privatnost", "Uvjeti", "Impresum", "Vozni redovi: Transitous i otvoreni izvori podataka"],
    "sl": ["Preskoči na vsebino", "Funkcije", "Načrtovalnik poti", "Pokritost", "Račun", "Za podjetja", "Prenesi aplikacijo", "Predlogi", "Za mesta", "Mediji", "O Publitu", "Podpri Publit", "Ena aplikacija za mestni in medkrajevni javni promet po vsej Evropi. Razvita na Dunaju, odprtokodna.", "Izdelek", "Poslovno", "Več", "Projekt", "Prevozniki", "Stik", "Zemljevid v živo", "iPhone beta", "Javni promet na Dunaju", "Javni promet v Evropi", "Načrtovalnik po državah", "Alternative in primerjave", "Vodniki", "Viri podatkov", "Zasebnost", "Pogoji", "Kolofon", "Vozni redi: Transitous in odprti viri podatkov"],
    "bg": ["Към съдържанието", "Функции", "Планер на маршрути", "Покритие", "Профил", "За бизнеса", "Изтегли приложението", "Предложения", "За градове", "Медии", "За Publit", "Подкрепи Publit", "Едно приложение за градски и междуградски обществен транспорт в Европа. Разработено във Виена, с отворен код.", "Продукт", "Бизнес", "Още", "Проект", "Превозвачи", "Контакт", "Карта в реално време", "iPhone бета", "Обществен транспорт във Виена", "Обществен транспорт в Европа", "Маршрути по държави", "Алтернативи и сравнения", "Ръководства", "Източници на данни", "Поверителност", "Условия", "Правна информация", "Разписания: Transitous и отворени източници на данни"],
    "ro": ["Sari la conținut", "Funcții", "Planificator de călătorii", "Acoperire", "Cont", "Pentru companii", "Descarcă aplicația", "Sugestii", "Pentru orașe", "Presă", "Despre Publit", "Susține Publit", "O singură aplicație pentru transportul urban și interurban din Europa. Dezvoltată la Viena, cu sursă deschisă.", "Produs", "Companii", "Mai multe", "Proiect", "Operatori de transport", "Contact", "Hartă în timp real", "iPhone beta", "Transport public în Viena", "Transport public în Europa", "Planificator pe țări", "Alternative și comparații", "Ghiduri", "Surse de date", "Confidențialitate", "Termeni", "Informații legale", "Orare: Transitous și surse deschise de date"],
    "sr": ["Pređi na sadržaj", "Funkcije", "Planer putovanja", "Pokrivenost", "Nalog", "Za preduzeća", "Preuzmi aplikaciju", "Predlozi", "Za gradove", "Mediji", "O Publitu", "Podrži Publit", "Jedna aplikacija za gradski i međugradski javni prevoz širom Evrope. Razvijena u Beču, otvorenog koda.", "Proizvod", "Poslovanje", "Više", "Projekat", "Prevoznici", "Kontakt", "Mapa uživo", "iPhone beta", "Javni prevoz u Beču", "Javni prevoz u Evropi", "Planer po državama", "Alternative i poređenja", "Vodiči", "Izvori podataka", "Privatnost", "Uslovi", "Pravne informacije", "Redovi vožnje: Transitous i otvoreni izvori podataka"],
    "bs": ["Preskoči na sadržaj", "Funkcije", "Planer putovanja", "Pokrivenost", "Račun", "Za preduzeća", "Preuzmi aplikaciju", "Prijedlozi", "Za gradove", "Mediji", "O Publitu", "Podrži Publit", "Jedna aplikacija za gradski i međugradski javni prijevoz širom Evrope. Razvijena u Beču, otvorenog koda.", "Proizvod", "Poslovanje", "Više", "Projekt", "Prijevoznici", "Kontakt", "Karta uživo", "iPhone beta", "Javni prijevoz u Beču", "Javni prijevoz u Evropi", "Planer po državama", "Alternative i poređenja", "Vodiči", "Izvori podataka", "Privatnost", "Uslovi", "Pravne informacije", "Redovi vožnje: Transitous i otvoreni izvori podataka"],
}
EXTRA = {
    "hr": ["Istraži","Jezici","Prijevoz do zračne luke","Linije i vozni redovi","Sve stranice"],
    "sl": ["Razišči","Jeziki","Prevoz do letališča","Linije in vozni redi","Vse strani"],
    "bg": ["Разгледай","Езици","Транспорт до летището","Линии и разписания","Всички страници"],
    "ro": ["Explorează","Limbi","Transport la aeroport","Linii și orare","Toate paginile"],
    "sr": ["Istraži","Jezici","Prevoz do aerodroma","Linije i redovi vožnje","Sve stranice"],
    "bs": ["Istraži","Jezici","Prevoz do aerodroma","Linije i redovi vožnje","Sve stranice"],
}
DEVELOPED = {"hr": "razvio", "sl": "razvil", "bg": "разработено от", "ro": "dezvoltat de", "sr": "razvio", "bs": "razvio"}
MENU = {"hr": "Izbornik", "sl": "Meni", "bg": "Меню", "ro": "Meniu", "sr": "Meni", "bs": "Meni"}
CRUMB = {"hr": "Putanja", "sl": "Navigacija", "bg": "Навигация", "ro": "Navigare", "sr": "Putanja", "bs": "Putanja"}

def translate(block, lang):
    assert len(ROWS[lang]) == len(KEYS)
    words = dict(zip(KEYS, ROWS[lang]))
    words.update(zip(("navExplore","navLanguage","footAirports","footLines","footDirectory"),EXTRA[lang]))
    def replace(m):
        key = m.group(2)
        return m.group(1) + html.escape(words[key], quote=False) + "<" if key in words else m.group(0)
    block = re.sub(r'(<[^>]*data-t="(\w+)"[^>]*>)[^<]*<', replace, block)
    block = re.sub(r'(<span data-t-html="footDev">).*?(<a\b)', lambda m: m.group(1) + DEVELOPED[lang] + " " + m.group(2), block, flags=re.S)
    for old, key in [("Product","fProd"),("Business","fBiz"),("More","fMore"),("Project","fProj"),("Konto","navAccount")]:
        block = block.replace(f'aria-label="{old}"', f'aria-label="{html.escape(words[key], quote=True)}"')
    return block.replace('aria-label="Menü / Menu"', f'aria-label="{MENU[lang]}"')
