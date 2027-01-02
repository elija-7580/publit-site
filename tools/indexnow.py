# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Meldet geänderte Seiten von publit.eu per IndexNow (Bing, DuckDuckGo, Yandex, Seznam …).

DuckDuckGo holt seine Web-Ergebnisse großteils von Bing. Bing kennt neue Seiten
oft erst nach Wochen; IndexNow sagt ihm sofort Bescheid.

  python3 tools/indexnow.py --all                 # alle URLs aus sitemap.xml
  python3 tools/indexnow.py --changed A..B        # nur Seiten, deren Dateien sich geändert haben
  python3 tools/indexnow.py --all --dry-run       # nur anzeigen
"""
import argparse
import json
import subprocess
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOST = "publit.eu"
KEY = "99253e6ef7874d83bcc7cb061b3a7009"  # öffentlich: liegt als /<KEY>.txt im Root
ENDPOINT = "https://api.indexnow.org/indexnow"
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}


def sitemap_urls():
    tree = ET.parse(ROOT / "sitemap.xml")
    return [loc.text.strip() for loc in tree.getroot().findall("s:url/s:loc", NS)]


def path_to_url(path):
    """'oeffis/index.html' -> https://publit.eu/oeffis/ ; andere Dateien -> None."""
    if path == "index.html":
        return f"https://{HOST}/"
    if path.endswith("/index.html"):
        return f"https://{HOST}/{path[: -len('index.html')]}"
    return None


def changed_urls(rev_range, known):
    # Ignore shared asset revisions and generated header links. --numstat
    # (unlike --name-only) evaluates -I and retains pages with other edits.
    chrome = (r'^ *<(link rel="stylesheet".*site\.css\?v=|'
              r'script .*src="[^"]*(site|account)\.js\?v=|'
              r'(nav>|details class="mnav").*href="/(airports|flughaefen)/"|'
              r'a .*data-t="navWishes")')
    out = subprocess.run(
        ["git", "diff", "--numstat", "--no-renames", "--diff-filter=AM",
         "-I", chrome, rev_range, "--", "*index.html"],
        cwd=ROOT, check=True, capture_output=True, text=True,
    ).stdout.splitlines()
    urls = {path_to_url(row.split("\t", 2)[2]) for row in out}
    return sorted(u for u in urls if u and u in known)


def submit(urls):
    body = json.dumps({
        "host": HOST,
        "key": KEY,
        "keyLocation": f"https://{HOST}/{KEY}.txt",
        "urlList": urls,
    }).encode()
    req = urllib.request.Request(
        ENDPOINT, data=body, method="POST",
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "User-Agent": "publit-site-indexnow/1.0",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code


def main():
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--all", action="store_true")
    g.add_argument("--changed", metavar="A..B")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    if not (ROOT / f"{KEY}.txt").is_file():
        sys.exit(f"Schlüsseldatei {KEY}.txt fehlt im Root")
    known = sitemap_urls()
    urls = known if a.all else changed_urls(a.changed, set(known))
    if not urls:
        print("IndexNow: keine geänderten Seiten")
        return
    print(f"IndexNow: {len(urls)} URL(s)")
    for u in urls[:20]:
        print("  ", u)
    if a.dry_run:
        return
    # 200 = angenommen, 202 = angenommen (Schlüssel wird noch geprüft)
    for i in range(0, len(urls), 10000):
        status = submit(urls[i:i + 10000])
        print("IndexNow-Antwort:", status)
        if status not in (200, 202):
            sys.exit(1)


if __name__ == "__main__":
    main()
