"""Reuse the homepage trip and photos on language hubs only."""
import hashlib
import re
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FIELDS = 'tripTitle f1Title f1Text f2Title f2Text f3Title f3Text f4Title f4Text film1 film2 film3 f5Title f5Text wText creator'.split()
COPY = {}
for row in Path(__file__).with_name('home_copy.txt').read_text().splitlines():
    key, *values = row.split('|')
    COPY[key] = dict(zip(FIELDS, map(escape, values), strict=True))


def version(name):
    return hashlib.sha256((ROOT / name).read_bytes()).hexdigest()[:10]


def render(path, page):
    lang = path.strip('/')
    labels = COPY[lang]
    labels = dict(labels, wTitle='Apple Watch', filmBanner='Marienplatz',
                  filmBannerSub=labels['film3'] + ' · U6 → Klinikum Großhadern')
    source = (ROOT / 'index.html').read_text()
    trip = re.search(r'<section class="trip-sec".*?</section>', source, re.S)[0]
    trip = re.sub(r'  <p class="trip-more">.*?</p>\n', '', trip)
    trip = re.sub(r' data-t="([^"]+)">[^<]*', lambda m: '>' + labels[m[1]], trip)
    trip = re.sub(r'alt="[^"]*"', 'alt=""', trip)
    trip = trip.replace(' data-lang-src', '').replace('assets/app/', '/assets/app/')
    def screenshot(match):
        stem = match[1]
        for suffix in (lang, 'en'):
            candidate = f'{stem}-{suffix}.webp'
            if (ROOT / candidate.lstrip('/')).is_file():
                return candidate
        return match[0]
    trip = re.sub(r'(/assets/app/[\w-]+)\.webp', screenshot, trip)
    photos = re.findall(r'<figure class="photo[^"]*"><img [^>]+></figure>', source)
    hero, maker = [re.sub('alt="[^"]*"', 'alt=""', p.replace('assets/team/', '/assets/team/')) for p in photos]
    hero = hero.replace('loading="lazy"', 'fetchpriority="high"')
    heading = re.search(r'(<h1>.*?)(?:\n</div>)', page, re.S)
    block = '<div class="b2b-hero"><div>' + heading[1] + '</div>' + hero + '</div>\n</div>'
    page = page[:heading.start()] + block + page[heading.end():]
    extra = f'''<div class="home">
{trip}
<section class="maker">{maker}<div><h2>{labels['creator']}</h2><p>Elija Friedrich-Ulrich</p></div></section>
</div>'''
    page = page.replace('</main>', extra + '\n</main>')
    return page.replace('</head>', f'''<link rel="stylesheet" href="/home.css?v={version('home.css')}">
<script defer src="/home-motion.js?v={version('home-motion.js')}"></script>
<script defer src="/international-trip.js?v={version('international-trip.js')}"></script>
</head>''')


def script():
    # Keep the interaction identical without running the DE/EN language switcher.
    js = (ROOT / 'site.js').read_text()
    start = js.index('/* ---------- One trip,')
    end = js.index('/* ---------- Home form:', start)
    return js[:js.index('/* ---------- Language')] + """
if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add('is-android');
""" + js[start:end] + 'openStop($(\'.stop.on\', trip));\n})();\n'


if __name__ == '__main__':
    (ROOT / 'international-trip.js').write_text(script())
