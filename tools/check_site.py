import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit


class HomepageAssets(HTMLParser):
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ("img", "script"):
            url = attrs.get("src", "")
        elif tag == "link" and attrs.get("rel") == "stylesheet":
            url = attrs.get("href", "")
        else:
            return
        path = urlsplit(url)
        if path.path and not path.scheme and not path.netloc:
            if not Path(path.path.lstrip("/")).is_file():
                raise SystemExit(f"Missing homepage asset: {url}")


HomepageAssets().feed(Path("index.html").read_text())
for source in Path("abdeckung/data").glob("*.json"):
    json.loads(source.read_text())

import re

# In-app notices (Publit apps read hinweise/hinweise.json, see Publit docs/FUNKTIONEN.md §3): same rules as the apps.
notices = json.loads(Path("hinweise/hinweise.json").read_text())["notices"]
assert len(notices) <= 20, "hinweise.json: at most 20 notices (the apps ignore larger files)"
for n in notices:
    for key in ("id", "from", "until", "title", "text"):
        assert n.get(key), f"hinweise.json: notice without {key}: {n.get('id')}"
    assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", n["from"]) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", n["until"]), f"hinweise.json: dates as yyyy-MM-dd: {n['id']}"
    assert n["from"] <= n["until"], f"hinweise.json: from after until: {n['id']}"
    for key in ("title", "text") + (("link",) if n.get("link") else ()):
        assert n[key].get("en"), f"hinweise.json: {key} needs English (fallback): {n['id']}"
    if n.get("url"):
        assert re.match(r"https://([a-z0-9-]+\.)*publit\.eu/", n["url"]), f"hinweise.json: url must be https on publit.eu: {n['id']}"

# Homepage photos in assets/startseite: iPhone Safari shows nothing for very large JPEGs (a 33-megapixel camera
# original broke the page on 03.12.2026), so keep the long side at 2400 px or less.
def jpeg_size(data):
    i = 2
    while i + 9 < len(data):
        marker, length = data[i + 1], int.from_bytes(data[i + 2:i + 4], "big")
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            return int.from_bytes(data[i + 7:i + 9], "big"), int.from_bytes(data[i + 5:i + 7], "big")
        i += 2 + length
    return 0, 0
for photo in Path("assets/startseite").glob("*.jp*g"):
    if max(jpeg_size(photo.read_bytes())) > 2400:
        raise SystemExit(f"{photo}: Foto zu groß für Safari auf dem iPhone, bitte auf höchstens 2400 px Kantenlänge verkleinern")

# Every page must load site.css/site.js/account.js with ?v=<first 7 of sha1(site.css + site.js + account.js)>, so browsers
# never pair new HTML with an old cached stylesheet (that broke the mobile menu once).
import hashlib, re
version = hashlib.sha1(Path("site.css").read_bytes() + Path("site.js").read_bytes() + Path("account.js").read_bytes()).hexdigest()[:7]
for page in Path(".").glob("**/index.html"):
    for ref in re.findall(r'(?:href|src)="[./]*(site\.(?:css|js)[^"]*)"', page.read_text()):
        if ref.split("?v=")[-1] != version:
            raise SystemExit(f"{page}: {ref} should be ?v={version} (update the version after changing site.css, site.js or account.js)")

# SEO / AI search: every indexable page has title, description, a self-canonical, valid JSON-LD and is in
# the sitemap; sitemap and llms.txt only point at pages that exist; landing pages match their JSON source.
import subprocess, sys
subprocess.run([sys.executable, "tools/test_seo_index_guard.py"], check=True)
subprocess.run([sys.executable, "tools/seo_index_guard.py"], check=True)
sitemap = set(re.findall(r"<loc>https://publit\.eu/([^<]*)</loc>", Path("sitemap.xml").read_text()))
for page in Path(".").glob("**/index.html"):
    if any(part in ("services", "node_modules") or part.startswith(".") for part in page.parts):
        continue
    text = page.read_text()
    if re.search(r'<meta name="robots" content="[^"]*noindex', text):
        continue
    path = "" if page.parent == Path(".") else page.parent.as_posix() + "/"
    for pattern, what in ((r"<title>[^<]{10,}</title>", "a <title>"),
                          (r'<meta name="description" content="[^"]{50,}">', "a meta description (50+ chars)"),
                          (rf'<link rel="canonical" href="https://publit\.eu/{re.escape(path)}">', "a self-canonical"),
                          (r'<script type="application/ld\+json">', "JSON-LD")):
        if not re.search(pattern, text):
            raise SystemExit(f"{page}: missing {what}")
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', text, re.S):
        json.loads(block)
    if path not in sitemap:
        raise SystemExit(f"{page}: indexable page missing from sitemap.xml")
for path in sitemap:
    if not Path(path or ".", "index.html").is_file():
        raise SystemExit(f"sitemap.xml lists https://publit.eu/{path}, which does not exist")
for path in re.findall(r"https://publit\.eu/([a-z0-9/.-]*[a-z0-9/])", Path("llms.txt").read_text()):
    if not (Path(path).is_file() or Path(path.rstrip("/"), "index.html").is_file()):
        raise SystemExit(f"llms.txt links https://publit.eu/{path}, which does not exist")
subprocess.run([sys.executable, "tools/landing.py", "--check"], check=True)
# the wiki (/wiki/, /en/wiki/) matches tools/wiki_content.py
subprocess.run([sys.executable, "tools/wiki.py", "--check"], check=True)
# International visitor and travel pages match their editorial source and reciprocal SEO clusters.
subprocess.run([sys.executable, "tools/tourism.py", "--check"], check=True)
subprocess.run([sys.executable, "tools/test_seo.py"], check=True)
subprocess.run([sys.executable, "tools/airports.py", "--check"], check=True)
subprocess.run([sys.executable, "tools/discover.py", "--check"], check=True)
subprocess.run([sys.executable, "tools/test_airports.py"], check=True)
# country and route pages match their data
subprocess.run([sys.executable, "tools/places.py", "--check"], check=True)
# pages in Croatian, Slovenian, Bulgarian and Romanian match the same data
subprocess.run([sys.executable, "tools/local.py", "--check"], check=True)
# one header and footer everywhere, and the planner script with its own version
subprocess.run([sys.executable, "tools/chrome.py", "--check"], check=True)
# English home page /en/ matches index.html and the EN table in site.js
subprocess.run([sys.executable, "tools/english_home.py", "--check"], check=True)
# English pages under /en/ match their German originals and the texts in tools/landing_pages.json
subprocess.run([sys.executable, "tools/english_pages.py", "--check"], check=True)
# Google Search Console: no "Not found (404)" or "Page with redirect" from our own links. Template links in
# scripts (href="${…}") are crawled as URLs, and internal links must hit a file or a folder with a slash.
import posixpath
for f in [*Path(".").glob("**/*.html"), *Path(".").glob("**/*.js")]:
    if any(part in ("services", "node_modules", "tools") or part.startswith(".") for part in f.parts):
        continue
    text = f.read_text()
    if re.search(r'(?:href|src)="\$\{', text):
        raise SystemExit(f'{f}: quoted template link (href="${{…}}"); build the quotes in JS, e.g. href=${{attr(u)}}')
    if f.suffix != ".html":
        continue
    for link in re.findall(r'(?:href|src)="([^"]*)"', re.sub(r"<script\b(?![^>]*ld\+json).*?</script>", "", text, flags=re.S)):
        # every ?q= address is crawled as a page of its own ("Alternative page with proper canonical tag"): link #q=
        if (re.search(r"routenplaner/\?q=", link) and "{search_term_string}" not in link) or "?at=" in link:
            raise SystemExit(f"{f}: link {link} should use #q=… or #at=… (Google crawls each ?q= and ?at= address)")
        target = link.split("#")[0].split("?")[0]
        if not target or re.match(r"[a-z]+:|//", target):
            continue
        rel = posixpath.normpath(posixpath.join(f.parent.as_posix(), target)) if not target.startswith("/") else target.lstrip("/") or "."
        p = Path(rel)
        if p.is_dir() and not target.endswith("/") and target not in (".", ".."):
            raise SystemExit(f"{f}: link {link} redirects (add a trailing slash)")
        if not (p.is_file() or (p / "index.html").is_file()):
            raise SystemExit(f"{f}: link {link} does not exist (404)")
