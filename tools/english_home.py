# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Builds the English home page /en/ from index.html and the EN table in site.js.

The home page switches to English in the browser, but search engines and AI crawlers only read the HTML,
so for them Publit had no English home page. This writes en/index.html with the English texts already in
the HTML, an English <head> and JSON-LD, links one level up, and hreflang pairs with /.

Run: python3 tools/english_home.py           (writes en/index.html)
     python3 tools/english_home.py --check   (fails if en/index.html is out of date)
Needs node (to read the EN table from site.js). Run after tools/chrome.py.
"""
import html
import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path

import chrome

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "en" / "index.html"
BASE = "https://publit.eu/"

TITLE = "Publit: Public transport app for local and long-distance travel across Europe"
DESC = ("Publit plans your trip by bus, tram, metro and train across Europe and guides you until you get off. "
        "Free, open source, for iPhone, Apple Watch and Android. With a route planner in the browser.")
FEATURES = ["Departures nearby", "Route planning across borders", "Live trip with a reminder to get off",
            "Apple Watch app", "Widgets", "Store your own tickets (e.g. KlimaTicket, Deutschlandticket)",
            "No ads and no tracking; account optional"]
KNOWS = ["Public transport", "Journey planning", "Route planning", "Real-time data", "GTFS", "GTFS-RT", "Open source"]
# alt texts and aria-labels have no data-t key; English for the ones on the home page
ATTRS = {
    "Mein Standort": "My location",
    "Liniennetz zum Antippen": "Network map: tap two cities",
    "Elija Friedrich-Ulrich arbeitet am Laptop an Publit": "Elija Friedrich-Ulrich working on Publit on a laptop",
    "Elija Friedrich-Ulrich zeigt Publit auf dem iPhone": "Elija Friedrich-Ulrich showing Publit on an iPhone",
    "Elija Friedrich-Ulrich, Gründer von Publit": "Elija Friedrich-Ulrich, founder of Publit",
    "Publit auf einem iPhone in der Hand": "Publit on an iPhone in a hand",
    "Publit: Abfahrten in der Nähe": "Publit: departures nearby",
    "Publit: Live-Fahrt": "Publit: live trip",
    "Publit: Route mit allen Schritten": "Publit: route with every step",
    "Publit: Verbindungen planen": "Publit: plan connections",
    "Fotos": "Photos",
    "Publit: abgelegte Tickets": "Publit: stored tickets",
    "Publit auf der Apple Watch": "Publit on the Apple Watch",
    "Öffis nach Stadt und Ratgeber": "Public transport by city, and guides",
    "Für Unternehmen": "For business", "Für wen ist Publit": "Who Publit is for", "Hell / Dunkel": "Light / Dark",
    "Karte der Abdeckung von Transitous weltweit": "Map of Transitous coverage worldwide",
    "Kontakt": "Contact", "Konto": "Account", "Mehr": "More", "Produkt": "Product", "Projekt": "Project",
    "Publit in Zahlen": "Publit in numbers", "App-Ansichten": "App screens", "Routenplaner": "Route planner",
}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}


def en_table():
    js = (r'const fs=require("fs");const s=fs.readFileSync(process.argv[1],"utf8");'
          r'const a=s.indexOf("const EN = {"),b=s.indexOf("const DE = {};");'
          r'process.stdout.write(JSON.stringify(new Function(s.slice(a,b)+";return EN")()))')
    out = subprocess.run(["node", "-e", js, str(ROOT / "site.js")], check=True, capture_output=True, text=True)
    return json.loads(out.stdout)


class Spans(HTMLParser):
    """Finds the content range of every element with data-t / data-t-html, and every data-ph attribute."""

    def __init__(self, text):
        super().__init__(convert_charrefs=False)
        self.lines = [0]
        for line in text.splitlines(keepends=True):
            self.lines.append(self.lines[-1] + len(line))
        self.stack, self.edits = [], []
        self.feed(text)

    def off(self):
        line, col = self.getpos()
        return self.lines[line - 1] + col

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        start = self.off()
        end = start + len(self.get_starttag_text())
        if "data-ph" in a:
            self.edits.append(("ph", start, end, a["data-ph"]))
        if tag == "img" and "data-lang-src" in a:
            self.edits.append(("image", start, end, None))
        if tag in VOID:
            return
        key = a.get("data-t") and ("t", a["data-t"]) or a.get("data-t-html") and ("html", a["data-t-html"])
        self.stack.append((tag, end, key))

    def handle_startendtag(self, tag, attrs):
        a = dict(attrs)
        if "data-ph" in a:
            start = self.off()
            self.edits.append(("ph", start, start + len(self.get_starttag_text()), a["data-ph"]))

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                _, cstart, key = self.stack[i]
                del self.stack[i:]
                if key:
                    self.edits.append((key[0], cstart, self.off(), key[1]))
                return


def translate(text, en):
    edits = Spans(text).edits
    for kind, a, b, key in sorted(edits, key=lambda e: e[1], reverse=True):
        if kind == "image":
            # Use the English screenshots from the first request, even without
            # JavaScript. Keep dark data-src images lazy until a dark visit.
            image = re.sub(r'(\s(?:data-)?src="[^"]*?)(?:-en)?\.webp"', r'\1-en.webp"', text[a:b])
            text = text[:a] + image + text[b:]
            continue
        if key not in en:
            continue
        if kind == "t":
            text = text[:a] + html.escape(en[key], quote=False) + text[b:]
        elif kind == "html":
            text = text[:a] + en[key] + text[b:]
        else:
            tag = re.sub(r'placeholder="[^"]*"', f'placeholder="{html.escape(en[key])}"', text[a:b])
            text = text[:a] + tag + text[b:]
    return text


def up_one_level(text):
    """Relative links and assets point one folder up; in-page anchors stay on /en/."""
    def fix(m):
        attr, url = m.group(1), m.group(2)
        if not url or re.match(r"[a-z]+:|/|#|\.\./|data:|\{", url):
            return m.group(0)
        return f'{attr}="../{url}"'
    text = re.sub(r'\b(href|src|data-src)="([^"]*)"', fix, text)

    def fix_set(m):
        parts = [p.strip() for p in m.group(1).split(",")]
        return 'srcset="' + ", ".join(p if re.match(r"[a-z]+:|/|\.\./", p) else "../" + p for p in parts) + '"'
    return re.sub(r'\bsrcset="([^"]*)"', fix_set, text)


def jsonld(en, de_graph):
    faq = [{"@type": "Question", "name": en[f"faq{i}q"],
            "acceptedAnswer": {"@type": "Answer", "text": en[f"faq{i}a"]}}
           for i in range(20) if f"faq{i}q" in en and f"faq{i}a" in en]
    url = BASE + "en/"
    graph = []
    for node in de_graph:
        node = json.loads(json.dumps(node))
        t = node.get("@type")
        if t == "WebPage":
            node.update({"@id": url + "#webpage", "url": url, "name": TITLE, "description": DESC, "inLanguage": "en"})
        elif t == "WebSite":
            node.update({"alternateName": "Publit transit app",
                         "description": "One app for local and long-distance public transport across Europe."})
            node.pop("inLanguage", None)
        elif t == "Organization":
            node["foundingLocation"]["name"] = "Vienna, Austria"
            node["knowsAbout"] = KNOWS
        elif t == "MobileApplication":
            node.update({"description": DESC, "featureList": FEATURES})
        elif t == "Person":
            node["jobTitle"] = "Founder and developer of Publit"
        elif t == "FAQPage":
            node.update({"@id": url + "#faq", "inLanguage": "en", "mainEntity": faq})
        graph.append(node)
    return {"@context": "https://schema.org", "@graph": graph}


def build():
    src = (ROOT / "index.html").read_text()
    en = en_table()
    head, body = src.split("</head>", 1)
    m = re.search(r'<script type="application/ld\+json">(.*?)</script>', head, re.S)
    ld = json.dumps(jsonld(en, json.loads(m.group(1))["@graph"]), ensure_ascii=False)
    head = head[:m.start(1)] + ld + head[m.end(1):]
    title, desc = html.escape(TITLE), html.escape(DESC)
    for pattern, repl in (
        (r"<title>[^<]*</title>", f"<title>{title}</title>"),
        (r'(<meta name="description" content=")[^"]*', rf"\g<1>{desc}"),
        (r'(<meta property="og:description" content=")[^"]*', rf"\g<1>{desc}"),
        (r'(<meta name="twitter:description" content=")[^"]*', rf"\g<1>{desc}"),
        (r'(<meta property="og:title" content=")[^"]*', rf"\g<1>{title}"),
        (r'(<meta property="og:image:alt" content=")[^"]*', rf"\g<1>{title}"),
        (r'(<meta name="twitter:title" content=")[^"]*', rf"\g<1>{title}"),
        (r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{BASE}en/">'),
        (r'(<meta property="og:url" content=")[^"]*', rf"\g<1>{BASE}en/"),
        (r'(<meta property="og:locale" content=")[^"]*', r"\g<1>en_GB"),
    ):
        head, n = re.subn(pattern, lambda _m, r=repl: _m.expand(r), head, count=1)
        if not n:
            raise SystemExit(f"index.html: {pattern} not found")
    head = head.replace('<html lang="de">', '<html lang="en">', 1)
    page = chrome.english_links(up_one_level(translate(head + "</head>" + body, en)))
    for de, eng in ATTRS.items():
        page = re.sub(rf'\b(alt|aria-label)="{re.escape(html.escape(de))}"', rf'\1="{html.escape(eng)}"', page)
    page = page.replace("<!doctype html>",
                        "<!doctype html>\n<!-- Generated by tools/english_home.py from index.html; do not edit by hand. -->", 1)
    return page


def main():
    page = build()
    if "--check" in sys.argv:
        if not OUT.is_file() or OUT.read_text() != page:
            raise SystemExit("en/index.html is out of date, run python3 tools/english_home.py")
        return
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(page)
    print("wrote", OUT.relative_to(ROOT))


if __name__ == "__main__":
    main()
