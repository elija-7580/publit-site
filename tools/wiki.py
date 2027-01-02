# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Builds the Publit wiki: what every feature of the app does and where to find it.

German at /wiki/ and /wiki/<topic>/, English at /en/wiki/ and /en/wiki/<topic>/, both as real HTML (no switching
in the browser), linked with hreflang. Texts live in tools/wiki_content.py. Header and footer come from
tools/chrome.py (this script is skipped there, like landing.py).

Run: python3 tools/wiki.py           (writes the pages)
     python3 tools/wiki.py --check   (fails if a page is out of date)
"""
import html
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import chrome  # noqa: E402
from english_home import translate  # noqa: E402
from wiki_content import PAGES, STAND  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://publit.eu/"
APP_STORE = "https://apps.apple.com/app/id6824481988"

L = {
    "de": {"home": "Startseite", "wiki": "Wiki", "kick": "Publit-Wiki", "where": "Wo in der App",
           "toc": "Auf dieser Seite", "more": "Weitere Themen", "ios": "Nur iPhone", "android": "Nur Android",
           "hubT": "Publit-Wiki: alle Funktionen der App erklärt",
           "hubH": "Was Publit kann, und wo du es findest.",
           "hubLead": "Jede Funktion der App in kurzen Worten, mit dem Weg dorthin. Gilt für iPhone und Android, wo nicht anders vermerkt.",
           "hubDesc": "Das Publit-Wiki erklärt jede Funktion der Öffi-App für iPhone und Android: Abfahrten, Routenplanung, Live-Fahrt, Pendelstrecke, Tickets, Widgets und Einstellungen.",
           "search": "Funktion suchen", "none": "Nichts gefunden. Fehlt eine Funktion? Wünsch sie dir.",
           "wish": "Funktion wünschen", "get": "App laden", "overview": "Funktionen im Überblick",
           "missing": "Etwas fehlt oder stimmt nicht? Schreib an support@publit.eu oder wünsch dir die Funktion.",
           "crumbs": "Brotkrumen", "lang": "EN"},
    "en": {"home": "Home", "wiki": "Wiki", "kick": "Publit wiki", "where": "Where in the app",
           "toc": "On this page", "more": "More topics", "ios": "iPhone only", "android": "Android only",
           "hubT": "Publit wiki: every feature of the app explained",
           "hubH": "What Publit does, and where to find it.",
           "hubLead": "Every feature of the app in a few words, with the way to it. Applies to iPhone and Android unless noted.",
           "hubDesc": "The Publit wiki explains every feature of the public transport app for iPhone and Android: departures, route planning, live trips, commutes, tickets, widgets and settings.",
           "search": "Search a feature", "none": "Nothing found. Missing a feature? Wish for it.",
           "wish": "Suggest a feature", "get": "Get the app", "overview": "Features at a glance",
           "missing": "Something missing or wrong? Write to support@publit.eu or wish for the feature.",
           "crumbs": "Breadcrumb", "lang": "DE"},
}

STYLE = """<style>
.wk{max-width:860px}
.wk .stand{font-size:14px;color:var(--faint);margin-top:10px}
.wk-toc{margin:30px 0 0}
.wk-toc b{display:block;font-size:14px;color:var(--faint);font-weight:600;margin-bottom:8px}
.wk-toc ul{list-style:none;margin:0;padding:0;columns:2 240px;column-gap:24px}
.wk-toc li{break-inside:avoid;padding:3px 0;font-size:15.5px}
.wk-toc a,.wk-topic li a{text-decoration:underline;text-underline-offset:2px;text-decoration-color:var(--line)}
.wk-item{padding:30px 0 26px;border-bottom:1px solid var(--line);scroll-margin-top:90px}
.wk-item h2{font-size:clamp(21px,2.2vw,25px);letter-spacing:-.01em;display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 12px}
.wk-item p{margin-top:10px;max-width:40em;color:var(--soft);font-size:16.5px;line-height:1.55}
.wk-item .wk-where{font-size:14.5px;color:var(--faint)}
.wk-item .wk-where b{font-weight:600;color:var(--soft)}
.wk-dev{font-size:12.5px;font-weight:600;letter-spacing:.01em;padding:2px 9px;border-radius:99px;border:1px solid var(--line);color:var(--soft)}
.wk-more{margin-top:48px}
.wk-more h2{font-size:22px}
.wk-more .cta{flex-wrap:wrap}
.wk-search{margin-top:30px;width:100%;max-width:460px;font:inherit;font-size:16px;padding:12px 16px;border:1px solid var(--line);border-radius:99px;background:var(--surface);color:var(--ink)}
.wk-grid{display:grid;gap:48px 40px;margin-top:28px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
.wk-topic h2{font-size:21px}
.wk-topic h2 a{text-decoration:none}
.wk-topic p{font-size:14.5px;color:var(--soft);margin-top:6px;line-height:1.45}
.wk-topic ul{list-style:none;margin:12px 0 0;padding:0}
.wk-topic li{font-size:15px;padding:3px 0}
.wk-none{margin-top:24px;color:var(--soft)}
.wk-note{margin-top:40px;font-size:14.5px;color:var(--faint);max-width:40em}
</style>"""


def esc(s):
    return html.escape(s, quote=True)


def page_url(p, lang):
    return BASE + ("wiki/" + p["slug"] + "/" if lang == "de" else "en/wiki/" + p["slug_en"] + "/")


def hub_url(lang):
    return BASE + ("wiki/" if lang == "de" else "en/wiki/")


def field(p, key, lang):
    return p[key] if lang == "de" else p[key + "_en"]


def item(it, lang):
    anchor, t_de, t_en, x_de, x_en, w_de, w_en, dev = it
    return {"id": anchor, "t": t_de if lang == "de" else t_en, "x": x_de if lang == "de" else x_en,
            "w": w_de if lang == "de" else w_en, "dev": dev}


# On the index, put the spacing inside the hit area. Wrapped links and
# device labels still fit their column at 320px.
HUB_STYLE = """<style>
.wk-topic li{padding:0}
.wk-topic li a{display:inline-block;max-width:100%;line-height:24px;min-height:24px}
</style>"""


def head(lang, title, desc, url, alt_de, alt_en, ld, depth):
    up = "../" * depth
    locale = "de_AT" if lang == "de" else "en_GB"
    return f'''<!-- SPDX-License-Identifier: LicenseRef-AllRightsReserved -->
<!-- SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich -->
<!-- Generated by tools/wiki.py from tools/wiki_content.py. Edit the texts there, then run the script. -->
<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="author" content="Elija Friedrich-Ulrich">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-itunes-app" content="app-id=6824481988">
<title>{esc(title)}</title>
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f4f4f2" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#111111" media="(prefers-color-scheme: dark)">
<link rel="icon" href="{up}assets/publit.svg">
<link rel="stylesheet" href="{up}site.css?v={chrome.asset_version()}">
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="de" href="{alt_de}">
<link rel="alternate" hreflang="en" href="{alt_en}">
<link rel="alternate" hreflang="x-default" href="{alt_de}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Publit">
<meta property="og:locale" content="{locale}">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="https://publit.eu/assets/publit-social.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="https://publit.eu/assets/publit-social.png">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
{STYLE}{HUB_STYLE if url == hub_url(lang) else ""}
</head>
<body>'''


def chrome_parts(lang, depth):
    up = "../" * depth
    top, foot = chrome.header(up, "features/"), chrome.footer(up)
    if lang == "en":
        top, foot = (chrome.english_links(translate(x, chrome.EN)) for x in (top, foot))
        top = top.replace('aria-label="Sprache / Language">EN<', 'aria-label="Sprache / Language">DE<')
    return top, foot


def script(lang, other):
    # The language button opens the same page in the other language (both are real pages).
    other_lang = "en" if lang == "de" else "de"
    return f'''<script>
(() => {{
const btn = document.querySelector('.lang');
if (btn) btn.addEventListener('click', () => {{ try {{ localStorage.setItem('lang', '{other_lang}'); }} catch (e) {{}} location.href = '{other}'; }});
const top = document.querySelector('.top');
addEventListener('scroll', () => top.classList.toggle('scrolled', scrollY > 10), {{passive: true}});
const q = document.querySelector('.wk-search');
if (q) q.addEventListener('input', () => {{
  const s = q.value.trim().toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
  let any = false;
  document.querySelectorAll('.wk-topic').forEach(t => {{
    let shown = 0;
    t.querySelectorAll('li').forEach(li => {{ const ok = !s || li.dataset.k.includes(s); li.hidden = !ok; if (ok) shown++; }});
    const ok = !s || shown > 0 || t.dataset.k.includes(s);
    t.hidden = !ok; if (ok) any = true;
    if (ok && shown === 0) t.querySelectorAll('li').forEach(li => li.hidden = false);
  }});
  document.querySelector('.wk-none').hidden = any;
}});
}})();
</script>
<script src="/analytics-consent.js" defer></script>
</body>
</html>
'''


def fold(s):
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")


def topic_page(p, lang):
    t = L[lang]
    depth = 2 if lang == "de" else 3
    url, alt_de, alt_en = page_url(p, lang), page_url(p, "de"), page_url(p, "en")
    title = field(p, "t", lang) + (" | Publit-Wiki" if lang == "de" else " | Publit wiki")
    desc = field(p, "lead", lang)
    items = [item(i, lang) for i in p["items"]]
    home = BASE if lang == "de" else BASE + "en/"
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "TechArticle", "@id": url + "#article", "url": url, "headline": field(p, "t", lang), "description": desc,
         "inLanguage": lang, "isPartOf": {"@id": BASE + "#website"}, "about": {"@id": BASE + "#app"},
         "author": {"@id": "https://friedrich-ulrich.com/#person"}, "breadcrumb": {"@id": url + "#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": url + "#breadcrumb", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Publit", "item": home},
            {"@type": "ListItem", "position": 2, "name": t["wiki"], "item": hub_url(lang)},
            {"@type": "ListItem", "position": 3, "name": field(p, "nav", lang), "item": url}]},
        {"@type": "MobileApplication", "@id": BASE + "#app", "name": "Publit", "url": BASE,
         "applicationCategory": "TravelApplication", "operatingSystem": "iOS, watchOS, Android, Wear OS",
         "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"}, "installUrl": APP_STORE},
        {"@type": "Person", "@id": "https://friedrich-ulrich.com/#person", "name": "Elija Samuel Friedrich-Ulrich",
         "url": "https://friedrich-ulrich.com/", "sameAs": ["https://github.com/elija-7580"]},
    ]}
    top, foot = chrome_parts(lang, depth)
    up = "../" * depth
    home_rel = up if lang == "de" else "../../"
    toc = "\n".join(f'      <li><a href="#{i["id"]}">{esc(i["t"])}</a></li>' for i in items)
    body = []
    for i in items:
        dev = f' <span class="wk-dev">{t[i["dev"]]}</span>' if i["dev"] else ""
        where = f'\n    <p class="wk-where"><b>{t["where"]}:</b> {esc(i["w"])}</p>' if i["w"] else ""
        body.append(f'  <section class="wk-item" id="{i["id"]}">\n    <h2>{esc(i["t"])}{dev}</h2>\n'
                    f'    <p>{esc(i["x"])}</p>{where}\n  </section>')
    others = "\n".join(f'      <a class="key" href="../{o["slug"] if lang == "de" else o["slug_en"]}/">{esc(field(o, "nav", lang))}</a>'
                       for o in PAGES if o is not p)
    other = "/" + (page_url(p, "en") if lang == "de" else page_url(p, "de"))[len(BASE):]
    return head(lang, title, desc, url, alt_de, alt_en, ld, depth) + f'''
{top}
<main id="main">
<section class="fpage wk">
  <nav class="crumbs" aria-label="{t["crumbs"]}"><a href="{home_rel}">{t["home"]}</a> › <a href="../">{t["wiki"]}</a> › <span>{esc(field(p, "nav", lang))}</span></nav>
  <p class="kicker"><span class="dot"></span><span>{t["kick"]}</span></p>
  <h1>{esc(field(p, "t", lang))}</h1>
  <p class="lead">{esc(desc)}</p>
  <p class="stand">{STAND[0] if lang == "de" else STAND[1]}</p>
  <nav class="wk-toc" aria-label="{t["toc"]}"><b>{t["toc"]}</b>
    <ul>
{toc}
    </ul>
  </nav>
{chr(10).join(body)}
  <div class="wk-more">
    <h2>{t["more"]}</h2>
    <div class="cta">
      <a class="key key-ink" href="../">{t["wiki"]}</a>
{others}
    </div>
  </div>
  <p class="wk-note">{t["missing"]}</p>
</section>
</main>
{foot}
''' + script(lang, other)


def hub(lang):
    t = L[lang]
    depth = 1 if lang == "de" else 2
    url = hub_url(lang)
    home = BASE if lang == "de" else BASE + "en/"
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "@id": url + "#webpage", "url": url, "name": t["hubT"], "description": t["hubDesc"],
         "inLanguage": lang, "isPartOf": {"@id": BASE + "#website"}, "about": {"@id": BASE + "#app"},
         "breadcrumb": {"@id": url + "#breadcrumb"},
         "hasPart": [{"@type": "TechArticle", "url": page_url(p, lang), "headline": field(p, "t", lang)} for p in PAGES]},
        {"@type": "BreadcrumbList", "@id": url + "#breadcrumb", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Publit", "item": home},
            {"@type": "ListItem", "position": 2, "name": t["wiki"], "item": url}]},
    ]}
    top, foot = chrome_parts(lang, depth)
    up = "../" * depth
    cards = []
    for p in PAGES:
        slug = p["slug"] if lang == "de" else p["slug_en"]
        lis = []
        for raw in p["items"]:
            i = item(raw, lang)
            k = esc(fold(i["t"] + " " + i["x"] + " " + i["w"]))
            dev = f' <span class="wk-dev">{t[i["dev"]]}</span>' if i["dev"] else ""
            lis.append(f'        <li data-k="{k}"><a href="{slug}/#{i["id"]}">{esc(i["t"])}</a>{dev}</li>')
        k = esc(fold(field(p, "t", lang) + " " + field(p, "lead", lang)))
        cards.append(f'    <article class="wk-topic" data-k="{k}">\n      <h2><a href="{slug}/">{esc(field(p, "nav", lang))}</a></h2>\n'
                     f'      <p>{esc(field(p, "lead", lang))}</p>\n      <ul>\n' + "\n".join(lis) + '\n      </ul>\n    </article>')
    home_rel = up if lang == "de" else "../"
    features = up + "features/"
    wishes = up + "wuensche/"
    other = "/en/wiki/" if lang == "de" else "/wiki/"
    return head(lang, t["hubT"], t["hubDesc"], url, hub_url("de"), hub_url("en"), ld, depth) + f'''
{top}
<main id="main">
<section class="fpage wk" style="max-width:none">
  <nav class="crumbs" aria-label="{t["crumbs"]}"><a href="{home_rel}">{t["home"]}</a> › <span>{t["wiki"]}</span></nav>
  <p class="kicker"><span class="dot"></span><span>{t["kick"]}</span></p>
  <h1>{t["hubH"]}</h1>
  <p class="lead">{t["hubLead"]}</p>
  <p class="stand">{STAND[0] if lang == "de" else STAND[1]}</p>
  <input class="wk-search" type="search" placeholder="{t["search"]}" aria-label="{t["search"]}">
  <p class="wk-none" hidden>{t["none"]}</p>
  <div class="wk-grid">
{chr(10).join(cards)}
  </div>
  <div class="wk-more">
    <div class="cta">
      <a class="key key-ink" href="{APP_STORE}">{t["get"]}</a>
      <a class="key" href="{features}">{t["overview"]}</a>
      <a class="key" href="{wishes}">{t["wish"]}</a>
    </div>
  </div>
  <p class="wk-note">{t["missing"]}</p>
</section>
</main>
{foot}
''' + script(lang, other)


def outputs():
    out = {"wiki/index.html": hub("de"), "en/wiki/index.html": hub("en")}
    for p in PAGES:
        out[f"wiki/{p['slug']}/index.html"] = topic_page(p, "de")
        out[f"en/wiki/{p['slug_en']}/index.html"] = topic_page(p, "en")
    return {rel: chrome.sign_head(text) for rel, text in out.items()}


def main():
    stale = []
    for rel, text in outputs().items():
        f = ROOT / rel
        if "--check" in sys.argv:
            if not f.is_file() or f.read_text() != text:
                stale.append(rel)
            continue
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(text)
    if stale:
        raise SystemExit("Wiki out of date, run python3 tools/wiki.py: " + ", ".join(stale))


if __name__ == "__main__":
    main()
