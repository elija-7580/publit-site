# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Generate human-friendly navigation from the actual sitemap, not arbitrary URLs.
Every indexable page is linked by its actual title; groups keep the directory compact.
"""
import html
import re
import sys
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path
import chrome
import tourism
from airports import marked_file

ROOT=Path(__file__).resolve().parent.parent
BASE=tourism.BASE
PATHS={"de":"entdecken/","en":"discover/"}
DATE="2026-12-29"
TEXT={
 "de":dict(title="Publit entdecken: Länder, Städte, Flughafenbusse und Routen",
           desc="Alle Inhalte von Publit auf einen Blick: Routenplaner nach Land und Stadt, Bahn- und Busverbindungen, Flughafen-Anreise, Linien und mehrsprachige Reiseführer.",
           intro="Wähle einen Bereich oder suche nach einem Ort, Flughafen oder einer Linie. Hier findest du die Seiten, die Publit tatsächlich anbietet.", search="Seite suchen", count="verlinkte Seiten", other="Weitere Sprachen",
           groups=["Flughäfen und Shuttles","Städte und Länder","Strecken und Verbindungen","Linien und Fahrpläne","Reiseziele und Reiseführer","App, Ratgeber und weitere Inhalte"], hubs=["Flughäfen","Länder & Städte","Linien","Reiseziele"]),
 "en":dict(title="Explore Publit: countries, cities, airport buses and routes",
           desc="Find all Publit pages: journey planners by country and city, train and bus routes, airport transport, line timetables and multilingual travel guides.",
           intro="Choose a section or search for a place, airport or line. This directory links the pages that actually exist on Publit.", search="Search pages",count="linked pages",other="Other languages",
           groups=["Airports and shuttles","Cities and countries","Routes and connections","Lines and timetables","Destinations and travel guides","App, guides and other information"],hubs=["Airports","Countries & cities","Lines","Travel guides"])
}
def e(s): return html.escape(str(s),quote=True)
def pages():
    paths=[n.text.removeprefix(BASE) for n in ET.parse(ROOT/"sitemap.xml").iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
    result=[]
    for p in paths:
        if p in PATHS.values(): continue
        file=ROOT/p/"index.html"
        assert file.is_file(),f"Missing sitemap page {p}"
        text=file.read_text()
        title=re.search(r'<title>(.*?)</title>',text,re.S)
        lang=re.search(r'<html lang="([^"]+)"',text)
        if not title or not lang: raise ValueError(f"Missing language/title {p}")
        title=html.unescape(title.group(1)).removesuffix(" | Publit").strip()
        l=lang.group(1).replace("sr-Latn","sr").replace("bs-Latn","bs")
        result.append((p,title,l))
    return result
def category(p):
    if p.startswith(("flughaefen/","airports/","zh-hant/airports/","zh-hans/airports/")) or "airport-by-public-transport" in p or "oeffis-zum-flughafen" in p: return 0
    if p.startswith(("routes/","verbindungen/","routen/")): return 2
    if p.startswith(("lines/","linien/")): return 3
    if p.startswith(("travel/","reise/","zh-hans/","zh-hant/")) or p in ("public-transport/visitors/","oeffis/besucher/"): return 4
    if p.startswith(("oeffis/","public-transport/")) and "karte/" not in p and "map/" not in p: return 1
    return 5
def card(p,title):
    return f'<a class="rp-route" data-directory-link href="/{e(p)}"><b>{e(title)}</b></a>'
def group(title,items):
    # The collapsed links remain in the static DOM and work without JavaScript.
    return f'<details class="fold directory-group"><summary>{e(title)} <span class="rp-note">({len(items)})</span></summary><div class="rp-routes">'+ "".join(card(p,title) for p,title,_ in sorted(items,key=lambda x:x[1].casefold()))+"</div></details>"
def build(lang,allpages):
    t=TEXT[lang]; own=[x for x in allpages if x[2]==lang]; others=defaultdict(list)
    for x in allpages:
        if x[2] not in ("de","en"): others[x[2]].append(x)
    hubpaths=("flughaefen/","oeffis/","linien/","oeffis/besucher/") if lang=="de" else ("airports/","public-transport/","lines/","public-transport/visitors/")
    body='<div class="cta">'+ "".join(f'<a class="key" href="/{p}">{e(label)}</a>' for p,label in zip(hubpaths,t["hubs"]))+"</div>"
    body+=f'<section class="rp-info"><label for="directory-search">{e(t["search"])}</label><input id="directory-search" type="search" class="directory-search" placeholder="{e(t["search"])}" autocomplete="off"><p class="rp-note" aria-live="polite" id="directory-count">{len(own)+sum(map(len,others.values()))} {e(t["count"])}</p>'
    for i,heading in enumerate(t["groups"]):
        items=[x for x in own if category(x[0])==i]
        if items: body+=group(heading,items)
    body+="</section>"
    body+=f'<section class="rp-info"><h2>{e(t["other"])}</h2>'
    labels={code:name for code,name,_ in chrome.LANGS}
    for l,items in sorted(others.items(),key=lambda x:labels.get(x[0],x[0])): body+=group(labels.get(l,l),items)
    body+="</section>"
    body+='<script src="/directory.js" defer></script>'
    alt=[("en",PATHS["en"]),("de",PATHS["de"])]
    page=tourism.shell(lang,PATHS[lang],t["title"]+" | Publit",t["desc"],t["title"],t["intro"],body,alt)
    return page.replace("Generated by tools/tourism.py. Edit tools/travel_content.py, then run tools/tourism.py.","Generated by tools/discover.py from sitemap.xml; do not edit by hand.")
def main():
    check="--check" in sys.argv
    allpages=pages(); stale=[]
    for lang,p in PATHS.items():
        dest=ROOT/p/"index.html"; value=build(lang,allpages)
        if not dest.is_file() or dest.read_text()!=value:
            if check: stale.append(p)
            else: dest.parent.mkdir(parents=True,exist_ok=True);dest.write_text(value)
    content="\n".join(f'  <url><loc>{BASE}{p}</loc><lastmod>{DATE}</lastmod><priority>0.8</priority></url>' for p in PATHS.values())
    if not marked_file(ROOT/"sitemap.xml","  <!-- discover:start -->","  <!-- discover:end -->",content,"</urlset>",check): stale.append("sitemap.xml")
    ll=f"## Browse the website\n- [Complete page directory]({BASE}discover/): routes, airports, cities, line timetables, visitor guides and language editions.\n- [German directory]({BASE}entdecken/)."
    if not marked_file(ROOT/"llms.txt","<!-- discover:start -->","<!-- discover:end -->",ll,check=check): stale.append("llms.txt")
    if stale: raise SystemExit("Directory stale: "+", ".join(stale))
    print("Directory:",len(allpages),"listed pages")
if __name__=="__main__": main()
