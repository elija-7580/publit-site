"""Verify reciprocal language clusters, source attribution and actual directory links."""
import json,re,unittest,xml.etree.ElementTree as ET
from pathlib import Path
from airports import ROOT,BASE,load,path,LANGS
from discover import PATHS
class AirportSEO(unittest.TestCase):
    def test_clusters(self):
        date,rows=load()
        ns={"s":"http://www.sitemaps.org/schemas/sitemap/0.9"}
        dates={u.findtext("s:loc",namespaces=ns):u.findtext("s:lastmod",namespaces=ns) for u in ET.parse(ROOT/"sitemap.xml").findall("s:url",ns)}
        self.assertGreaterEqual(len(rows),140)
        for a in rows:
            for lang in LANGS:
                p=path(lang,a); text=(ROOT/p/"index.html").read_text()
                self.assertIn(f'<html lang="{lang}">',text)
                self.assertIn(f'<link rel="canonical" href="{BASE+p}">',text)
                for other in LANGS:
                    self.assertIn(f'hreflang="{other}" href="{BASE+path(other,a)}"',text)
                graph=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',text,re.S).group(1))["@graph"]
                airport=next(x for x in graph if x["@type"]=="Airport")
                self.assertEqual(airport["iataCode"],a["iata"])
                self.assertEqual(airport["address"]["addressCountry"],a["country"].upper())
                self.assertEqual(graph[0]["citation"],a["sources"])
                self.assertEqual(graph[0]["dateModified"],a.get("checked",date))
                self.assertEqual(dates[BASE+p],a.get("checked",date))
                for url in a["sources"]:
                    self.assertIn(f'href="{url.replace("&","&amp;")}"',text)
                self.assertIn("#q=",text)
    def test_directory(self):
        sitemap=[n.text.removeprefix(BASE) for n in ET.parse(ROOT/"sitemap.xml").iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        self.assertEqual(len(sitemap),len(set(sitemap)))
        directories="".join((ROOT/p/"index.html").read_text() for p in PATHS.values())
        for p in sitemap:
            self.assertTrue((ROOT/p/"index.html").is_file(),p)
            if p not in PATHS.values():
                self.assertIn(f'data-directory-link href="/{p}"',directories,p)
    def test_picker(self):
        _, guides = load()
        expected = {a["iata"]: a["slug"] for a in guides}
        for path in ["airports/", "en/airport-by-public-transport/"]:
            page = (ROOT/path/"index.html").read_text()
            data = json.loads(re.search(r'id="airport-data">(.*?)</script>',page,re.S).group(1))
            self.assertEqual(len({row[0] for row in data}),len(data))
            self.assertEqual({row[0]:row[6] for row in data if len(row)>4},expected)
            self.assertTrue({"VIE","LHR","CDG","JTR"} <= {row[0] for row in data})
            for code, name, city, country, *extra in data:
                self.assertRegex(code, r"^[A-Z]{3}$")
                self.assertRegex(country, r"^[A-Z]{2}$")
                self.assertTrue(name.strip() and city.strip(),code)
                self.assertLessEqual(len(" to ".join(extra[:2] or [name,city])),200,code)
    def test_language_menu(self):
        from chrome import LANGS as choices
        for p in ["","en/","sl/","hr/","zh-hant/","airports/","entdecken/"]:
            text=(ROOT/p/"index.html").read_text()
            self.assertIn('class="language-menu"',text,p)
            for _,label,_ in choices: self.assertIn(label,text,p)
if __name__=="__main__": unittest.main()
