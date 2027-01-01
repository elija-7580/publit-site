# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Regression checks for international SEO clusters and discoverability."""
import json
import re
import unittest
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree

import holiday_content as holidays
import travel_content as tc
import tourism

ROOT = Path(__file__).resolve().parent.parent

class Metadata(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.lang = None
        self.alts = {}
        self.canonical = None
        self.desc = None
        self.title = ""
        self.in_title = False
        self.headings = 0
        self.hrefs = set()
        self.feed((ROOT / path / "index.html").read_text())

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang")
        elif tag == "link" and a.get("rel") == "alternate" and "hreflang" in a:
            if a["hreflang"] in self.alts:
                raise AssertionError("Duplicate hreflang: " + a["hreflang"])
            self.alts[a["hreflang"]] = a.get("href")
        elif tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")
        elif tag == "meta" and a.get("name") == "description":
            self.desc = a.get("content")
        elif tag == "title":
            self.in_title = True
        elif tag == "h1":
            self.headings += 1
        elif tag == "a":
            self.hrefs.add(a.get("href", ""))

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data

class SeoTests(unittest.TestCase):
    def test_reciprocal_clusters(self):
        clusters = [tc.guide_paths()] + [[(lang, tc.path_for(lang, d["slug"])) for lang in tc.LANGS] for d in tc.destinations()]
        seen_titles, seen_desc = set(), set()
        sitemap = [e.text for e in ElementTree.parse(ROOT / "sitemap.xml").iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        self.assertEqual(len(sitemap), len(set(sitemap)), "Duplicate sitemap entry")
        for cluster in clusters:
            expected = {lang: tourism.BASE + path for lang, path in cluster}
            expected["x-default"] = expected["en"]
            for lang, path in cluster:
                with self.subTest(path=path):
                    m = Metadata(path)
                    self.assertEqual(m.lang, lang)
                    self.assertEqual(m.canonical, expected[lang])
                    self.assertEqual(m.alts, expected)
                    self.assertIn(m.canonical, sitemap)
                    self.assertEqual(m.headings, 1)
                    self.assertTrue(m.title)
                    self.assertIsNotNone(m.desc)
                    self.assertNotIn(m.title, seen_titles)
                    self.assertNotIn(m.desc, seen_desc)
                    seen_titles.add(m.title)
                    seen_desc.add(m.desc)

    def test_discoverability(self):
        for home in ("", "en/"):
            m = Metadata(home)
            for _, (path, _) in tc.GUIDE_LOCALES.items():
                self.assertTrue(any(h.rstrip("/") == path.rstrip("/") or h.endswith("/"+path) for h in m.hrefs), (home,path))

    def test_holiday_links_and_planner(self):
        for guide, lang in (("ratgeber", "de"), ("en/guides", "en")):
            links = {h.split("#")[0] for h in Metadata(guide).hrefs if h.endswith("#feiertage")}
            self.assertEqual(len(links), len(holidays.CITIES))
            cities = set()
            for link in links:
                path = (ROOT / guide / link).resolve()
                with self.subTest(path=path):
                    meta = Metadata(path)
                    self.assertEqual(meta.lang, lang)
                    slug = meta.alts["en"].rstrip("/").split("/")[-1]
                    cities.add(slug)
                    data = holidays.CITIES[slug]
                    page = (path / "index.html").read_text()
                    self.assertEqual(page.count('id="feiertage"'), 1)
                    self.assertIn('href="#rp-form"', page)
                    self.assertIn('id="rp-form"', page)
                    examples = json.loads(re.search(r"window.PUBLIT_EXAMPLES = (.*?);", page)[1])
                    self.assertIn(data["stops"], examples)
                    for date, times in data["times"].items():
                        self.assertIn(date, holidays.DAYS)
                        self.assertIn(times, page)
            self.assertEqual(cities, set(holidays.CITIES))

    def test_country_claims(self):
        for path in ("public-transport/albania/", "public-transport/montenegro/"):
            m = Metadata(path)
            self.assertNotIn("train, tram, metro and bus", m.desc)
            self.assertIn("available services", m.desc)

if __name__ == "__main__":
    unittest.main()
