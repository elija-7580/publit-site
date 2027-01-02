# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Builds English URLs for pages that otherwise switch to English only in the browser.

/ueber/ -> /en/about/, /partner/ -> /en/partner/, /presse/ -> /en/press/ and the landing pages with an
"en_slug" in tools/landing_pages.json (/alternativen/ -> /en/best-public-transport-apps-europe/ ...). Crawlers, AI search and people who
share a link see English HTML; the German page stays the original. Texts come from each page's inline EN table
(the same one the language button uses), so there is nothing extra to translate by hand except title,
description and alt texts below.

Run after tools/chrome.py (and tools/ueber.py / tools/partner.py / tools/landing.py):
     python3 tools/english_pages.py           (writes the pages)
     python3 tools/english_pages.py --check   (fails if one is out of date)
"""
import html
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import chrome  # noqa: E402
from airport_finder import finder
from english_home import translate  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://publit.eu/"
# German folder -> (English folder, title, description)
PAGES = {
    "ueber/": ("en/about/", "About Publit: who is behind it, how it earns money, what works today",
               "Publit is one app for local and long-distance public transport across Europe, built in Vienna: who is behind it, how it plans to earn money, what works today and why the EU passenger package matters to it."),
    "partner/": ("en/partner/", "Publit for transit operators and associations: sell tickets across Europe",
                 "Publit sells tickets of transit operators, transport associations, rail and bus companies right on the planned connection. Commission per ticket, no licence fee. Pilot partners wanted."),
    "presse/": ("en/press/", "Publit press: press kit, images and contact",
                "Press kit for Publit, the open app for local and long-distance public transport across Europe: numbers, high-resolution images, logo and contact."),
}
# landing pages with an English page of their own (tools/landing_pages.json)
PAGES.update({p["slug"] + "/": (f"en/{p['en_slug']}/", p["title_en"], p["description_en"])
              for p in json.loads((ROOT / "tools" / "landing_pages.json").read_text()) if p.get("en_slug")})
# home stays in English; every other link to a page with an English twin is moved by chrome.english_links()
LINKS = {"../../": "../"}
ALT = {
    "Elija Friedrich-Ulrich arbeitet am Laptop an Publit": "Elija Friedrich-Ulrich working on Publit on a laptop",
    "Elija Friedrich-Ulrich zeigt Publit auf dem iPhone": "Elija Friedrich-Ulrich showing Publit on an iPhone",
    "Elija Friedrich-Ulrich, Gründer und Entwickler von Publit": "Elija Friedrich-Ulrich, founder and developer of Publit",
    "Publit auf drei iPhones: Abfahrten in der Nähe, Route und Live-Fahrt": "Publit on three iPhones: departures nearby, route and live trip",
    "Publit auf einem iPhone in der Hand": "Publit on an iPhone in a hand",
    "Publit auf iPhone, Android und Apple Watch": "Publit on iPhone, Android and Apple Watch",
    "Publit im dunklen Design auf drei iPhones": "Publit in dark mode on three iPhones",
    "Publit-Logo dunkel": "Publit logo, dark", "Publit-Logo hell": "Publit logo, light",
    "Publit-Tischaufsteller für Verkehrsunternehmen": "Publit table display for transit operators",
    "Publit: Karte, Tickets und Android-Karte": "Publit: map, tickets and the Android map",
    "Publit-Aufsteller für Verkehrsunternehmen: Pilotpartner gesucht": "Publit display for transit operators: pilot partners wanted",
    "Elija Friedrich-Ulrich zeigt Publit (Foto: Christoph Grossberger, Gross Digital)": "Elija Friedrich-Ulrich showing Publit (photo: Christoph Grossberger, Gross Digital)",
    "Brotkrumen": "Breadcrumb", "Produkt": "Product", "Für Unternehmen": "For business", "Mehr": "More", "Projekt": "Project",
}


def en_table(text):
    m = re.search(r"const EN = (\{.*?\});\n", text, re.S)
    out = subprocess.run(["node", "-e", "process.stdout.write(JSON.stringify(" + m.group(1) + "))"],
                         check=True, capture_output=True, text=True)
    return json.loads(out.stdout)


def down_one_level(text, de_dir):
    """The English page sits one folder deeper: '../x' becomes '../../x', and files next to the German page
    ('bilder/a.jpg') are linked in the German folder ('../../presse/bilder/a.jpg')."""
    def move(url):
        return "../" + url if url.startswith("../") else "../../" + de_dir + url

    def fix(m):
        attr, url = m.group(1), m.group(2)
        if not url or re.match(r"[a-z]+:|/|#|data:|\{", url):
            return m.group(0)
        url = move(url)
        return f'{attr}="{LINKS.get(url, url)}"'
    text = re.sub(r'\b(href|src|data-src)="([^"]*)"', fix, text)

    def fix_set(m):
        parts = [p.strip() for p in m.group(1).split(",")]
        return 'srcset="' + ", ".join(p if re.match(r"[a-z]+:|/", p) else move(p) for p in parts) + '"'
    return re.sub(r'\bsrcset="([^"]*)"', fix_set, text)


def fix_jsonld(text, en, de_url, en_url, title, desc):
    m = re.search(r'<script type="application/ld\+json">(.*?)</script>', text, re.S)
    if not m:
        return text
    ld = json.loads(m.group(1))
    for node in ld.get("@graph", []):
        if node.get("url") == de_url:
            node.update({"@id": en_url + "#webpage", "url": en_url, "name": title, "description": desc, "inLanguage": "en"})
        if node.get("@type") == "BreadcrumbList":
            node["@id"] = en_url + "#breadcrumb"
            items = node["itemListElement"]
            items[0]["item"] = BASE + "en/"
            items[-1].update({"item": en_url, "name": en.get("crumb", items[-1]["name"])})
        if node.get("@type") == "FAQPage":
            n = len(node["mainEntity"])
            node.update({"@id": en_url + "#faq", "inLanguage": "en", "mainEntity": [
                {"@type": "Question", "name": en[f"q{i}"], "acceptedAnswer": {"@type": "Answer", "text": en[f"a{i}"]}}
                for i in range(n)]})
        if node.get("breadcrumb"):
            node["breadcrumb"] = {"@id": en_url + "#breadcrumb"}
        if node.get("@type") == "Service":
            node.pop("description", None)
            node.update({"name": "Ticket sales through Publit", "serviceType": "Sale of public transport tickets as an agent",
                         "audience": {"@type": "BusinessAudience", "audienceType": "Transit operators, transport associations, rail and bus companies"}})
    return text[:m.start(1)] + json.dumps(ld, ensure_ascii=False) + text[m.end(1):]


def build(de_dir):
    en_dir, title, desc = PAGES[de_dir]
    src = (ROOT / de_dir / "index.html").read_text()
    en = en_table(src)
    de_url, en_url = BASE + de_dir, BASE + en_dir
    t, d = html.escape(title), html.escape(desc)
    head, body = src.split("</head>", 1)
    head = head.replace('<html lang="de">', '<html lang="en">', 1)
    for pattern, repl in (
        (r"<title>[^<]*</title>", f"<title>{t}</title>"),
        (r'(<meta name="description" content=")[^"]*', rf"\g<1>{d}"),
        (r'(<meta property="og:description" content=")[^"]*', rf"\g<1>{d}"),
        (r'(<meta name="twitter:description" content=")[^"]*', rf"\g<1>{d}"),
        (r'(<meta property="og:title" content=")[^"]*', rf"\g<1>{t}"),
        (r'(<meta name="twitter:title" content=")[^"]*', rf"\g<1>{t}"),
        (r'(<meta property="og:image:alt" content=")[^"]*', r"\g<1>Publit: One app for local and long-distance public transport across Europe"),
        (r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{en_url}">'),
        (r'(<meta property="og:url" content=")[^"]*', rf"\g<1>{en_url}"),
        (r'(<meta property="og:locale" content=")[^"]*', r"\g<1>en_GB"),
    ):
        head, n = re.subn(pattern, lambda _m, r=repl: _m.expand(r), head, count=1)
        if not n and "og:" not in pattern and "twitter" not in pattern:
            raise SystemExit(f"{de_dir}: {pattern} not found")
    head = fix_jsonld(head, en, de_url, en_url, title, desc)
    page = chrome.english_links(down_one_level(translate(head + "</head>" + body, en), de_dir))
    for de, eng in ALT.items():
        page = re.sub(rf'\b(alt|aria-label)="{re.escape(html.escape(de, quote=True))}"', rf'\1="{html.escape(eng)}"', page)
    page = re.sub(r"^if .*?location\.replace\('/en/[^']+' \+ location\.hash\);\n", "", page, count=1, flags=re.M)
    # this page is English; the language button opens the German page
    page, n = re.subn(r"let lang = [^\n]*;", "let lang = 'en';", page, count=1)
    page, m = re.subn(r"btn\.addEventListener\('click', \(\) => \{[^\n]*\}\);",
                      f"btn.addEventListener('click', () => {{ try {{ localStorage.setItem('lang', 'de'); }} catch (e) {{}} location.href = '/{de_dir}' + location.hash; }});",
                      page, count=1)
    if not (n and m):
        raise SystemExit(f"{de_dir}: language script not found")
    page = page.replace("<!doctype html>", f"<!doctype html>\n<!-- Generated by tools/english_pages.py from {de_dir}index.html; do not edit by hand. -->", 1)
    if de_dir == "oeffis-zum-flughafen/":
        first = '<div class="sup-block">'
        assert first in page
        page = page.replace(first, finder() + (
            '<p class="rp-note">Vienna service changes · <a href="https://www.oebb.at/en/reiseplanung-services/oebb-zugverbindungen/anreise-zum-flughafen-wien">ÖBB airport trains</a>'
            ' · <a href="https://www.cityairporttrain.com/en/info-service/flughafen-transfer-wien/">CAT replacement bus</a></p>'
        ) + first, 1)
    return en_dir, page


def main():
    stale = []
    for de_dir in PAGES:
        en_dir, page = build(de_dir)
        out = ROOT / en_dir / "index.html"
        if "--check" in sys.argv:
            if not out.is_file() or out.read_text() != page:
                stale.append(en_dir)
            continue
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page)
        print("wrote", out.relative_to(ROOT))
    if stale:
        raise SystemExit("Out of date, run python3 tools/english_pages.py: " + ", ".join(stale))


if __name__ == "__main__":
    main()
